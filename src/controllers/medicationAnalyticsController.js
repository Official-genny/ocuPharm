import database from "../db/database.js";

async function getMedicationAnalytics(req, res) {
  const rxcui = req.params.rxcui;

  if (!/^\d+$/.test(rxcui)) {
    return res.status(400).json({ error: "RxCUI must contain digits only." });
  }

  try {
    const summaryResult = await database.query(
      `SELECT medications.route,
              COUNT(reports.report_id) AS total_reports,
              COUNT(reports.report_id)
                FILTER (WHERE reports.serious = '1') AS serious_reports,
              COUNT(reports.report_id)
                FILTER (WHERE reports.serious = '2') AS non_serious_reports,
              COUNT(reports.report_id)
                FILTER (
                  WHERE reports.serious IS NULL
                    OR reports.serious NOT IN ('1', '2')
                ) AS unknown_seriousness_reports
       FROM medications
       LEFT JOIN adverse_event_reports AS reports
         ON reports.rxcui = medications.rxcui
       WHERE medications.rxcui = $1
       GROUP BY medications.rxcui, medications.route`,
      [rxcui],
    );

    if (summaryResult.rows.length === 0) {
      return res.status(404).json({
        error: `No saved adverse-event data found for RxCUI ${rxcui}.`,
      });
    }

    const [categoryResult, reactionResult] = await Promise.all([
      database.query(
        `SELECT organ_category,
                COUNT(*) AS occurrences,
                COUNT(DISTINCT report_id) AS reports
         FROM adverse_event_reactions
         WHERE rxcui = $1
         GROUP BY organ_category
         ORDER BY occurrences DESC, organ_category ASC`,
        [rxcui],
      ),
      database.query(
        `SELECT term,
                COUNT(*) AS occurrences,
                COUNT(DISTINCT report_id) AS reports
         FROM adverse_event_reactions
         WHERE rxcui = $1
           AND term IS NOT NULL
           AND term <> ''
         GROUP BY term
         ORDER BY occurrences DESC, LOWER(term) ASC
         LIMIT 10`,
        [rxcui],
      ),
    ]);

    const summary = summaryResult.rows[0];

    return res.json({
      rxcui,
      medicationRoute: summary.route,
      dataCoverage: "Only reports fetched and saved by OcuPharm are included.",
      interpretationNote:
        "Adverse-event reports do not prove that the medication caused a reaction.",
      summary: {
        totalReports: Number(summary.total_reports),
        seriousReports: Number(summary.serious_reports),
        nonSeriousReports: Number(summary.non_serious_reports),
        unknownSeriousnessReports: Number(
          summary.unknown_seriousness_reports,
        ),
      },
      reactionCategories: categoryResult.rows.map((row) => ({
        category: row.organ_category,
        occurrences: Number(row.occurrences),
        reports: Number(row.reports),
      })),
      commonReactions: reactionResult.rows.map((row) => ({
        term: row.term,
        occurrences: Number(row.occurrences),
        reports: Number(row.reports),
      })),
    });
  } catch (error) {
    console.error("Could not retrieve adverse-event analytics:", error.message);
    return res.status(500).json({
      error: "Could not retrieve adverse-event analytics.",
    });
  }
}

export default getMedicationAnalytics;
