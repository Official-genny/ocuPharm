import database from "./database.js";

const pageCache = new Map();
const cacheDuration = 15 * 60 * 1000;
const maximumCachedPages = 250;

function getCacheKey(rxcui, page) {
  return `${rxcui}:${page}`;
}

export function clearAdverseEventPageCache() {
  pageCache.clear();
}

export function rememberAdverseEventPage(rxcui, page, savedData) {
  const key = getCacheKey(rxcui, page);
  pageCache.delete(key);
  pageCache.set(key, {
    ...savedData,
    expiresAt: Date.now() + cacheDuration,
  });

  if (pageCache.size > maximumCachedPages) {
    const oldestKey = pageCache.keys().next().value;
    pageCache.delete(oldestKey);
  }
}

async function readAdverseEvents(rxcui, page, pageSize) {
  const key = getCacheKey(rxcui, page);
  const memoryData = pageCache.get(key);

  if (memoryData && memoryData.expiresAt > Date.now()) {
    return memoryData;
  }

  if (memoryData) {
    pageCache.delete(key);
  }

  const cacheResult = await database.query(
    `SELECT medications.route,
            medications.updated_at,
            cached_pages.response,
            cached_pages.fetched_at
     FROM (SELECT $1::text AS rxcui) AS requested
     LEFT JOIN medications ON medications.rxcui = requested.rxcui
     LEFT JOIN adverse_event_pages AS cached_pages
       ON cached_pages.rxcui = requested.rxcui
      AND cached_pages.page = $2`,
    [rxcui, page],
  );
  const medication = cacheResult.rows[0];

  if (medication?.response) {
    const response =
      typeof medication.response === "string"
        ? JSON.parse(medication.response)
        : medication.response;

    const savedData = {
      route: medication.route,
      response,
      cachedAt: medication.fetched_at,
      cacheSource: "openFDA",
    };
    rememberAdverseEventPage(rxcui, page, savedData);
    return savedData;
  }

  const savedResult = await database.query(
    `SELECT saved_reports.report_id,
            saved_reports.received_date,
            saved_reports.serious,
            saved_reports.total_saved_reports,
            COALESCE(
              JSON_AGG(
                JSON_BUILD_OBJECT(
                  'term', reactions.term,
                  'outcome', reactions.outcome,
                  'organCategory', reactions.organ_category
                )
                ORDER BY reactions.reaction_index
              ) FILTER (WHERE reactions.reaction_index IS NOT NULL),
              '[]'::json
            ) AS reactions
     FROM (
       SELECT report_id,
              received_date,
              serious,
              COUNT(*) OVER() AS total_saved_reports
       FROM adverse_event_reports
       WHERE rxcui = $1
       ORDER BY received_date DESC NULLS LAST, report_id DESC
       LIMIT $2 OFFSET $3
     ) AS saved_reports
     LEFT JOIN adverse_event_reactions AS reactions
       ON reactions.rxcui = $1
      AND reactions.report_id = saved_reports.report_id
     GROUP BY saved_reports.report_id,
              saved_reports.received_date,
              saved_reports.serious,
              saved_reports.total_saved_reports
     ORDER BY saved_reports.received_date DESC NULLS LAST,
              saved_reports.report_id DESC`,
    [rxcui, pageSize, (page - 1) * pageSize],
  );

  const savedData = {
    route: medication?.route || null,
    savedEvents: savedResult.rows.map((event) => ({
      reportId: event.report_id,
      receivedDate: event.received_date,
      serious: event.serious,
      reactions:
        typeof event.reactions === "string"
          ? JSON.parse(event.reactions)
          : event.reactions,
    })),
    totalSavedReports: Number(
      savedResult.rows[0]?.total_saved_reports || 0,
    ),
    cachedAt: medication?.updated_at || null,
  };

  if (savedData.savedEvents.length > 0) {
    rememberAdverseEventPage(rxcui, page, savedData);
  }

  return savedData;
}

export default readAdverseEvents;
