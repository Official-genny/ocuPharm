import database from "./database.js";

async function saveAdverseEvents(rxcui, medicationRoute, events, pageData) {
  const client = await database.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `INSERT INTO medications (rxcui, route)
       VALUES ($1, $2)
       ON CONFLICT (rxcui)
       DO UPDATE SET route = EXCLUDED.route, updated_at = NOW()`,
      [rxcui, medicationRoute],
    );

    if (events.some((event) => !event.reportId)) {
      throw new Error("An adverse-event report is missing its report ID.");
    }

    const savedEvents = events;
    const reportIds = savedEvents.map((event) => event.reportId);

    if (savedEvents.length > 0) {
      const reportValues = [];
      const reportRows = savedEvents.map((event, index) => {
        const offset = index * 4;
        reportValues.push(
          rxcui,
          event.reportId,
          event.receivedDate || null,
          event.serious || null,
        );
        return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4})`;
      });

      await client.query(
        `INSERT INTO adverse_event_reports
          (rxcui, report_id, received_date, serious)
         VALUES ${reportRows.join(", ")}
         ON CONFLICT (rxcui, report_id)
         DO UPDATE SET
           received_date = EXCLUDED.received_date,
           serious = EXCLUDED.serious`,
        reportValues,
      );

      await client.query(
        `DELETE FROM adverse_event_reactions
         WHERE rxcui = $1 AND report_id = ANY($2::text[])`,
        [rxcui, reportIds],
      );
    }

    const reactionRows = [];
    const reactionValues = [];
    let reactionRowIndex = 0;

    for (const event of savedEvents) {
      for (let reactionIndex = 0; reactionIndex < event.reactions.length; reactionIndex += 1) {
        const reaction = event.reactions[reactionIndex];
        const offset = reactionRowIndex * 6;
        reactionValues.push(
          rxcui,
          event.reportId,
          reactionIndex,
          reaction.term || null,
          reaction.outcome || null,
          reaction.organCategory,
        );
        reactionRows.push(
          `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6})`,
        );
        reactionRowIndex += 1;
      }
    }

    if (reactionRows.length > 0) {
      await client.query(
        `INSERT INTO adverse_event_reactions
          (rxcui, report_id, reaction_index, term, outcome, organ_category)
         VALUES ${reactionRows.join(", ")}`,
        reactionValues,
      );
    }

    if (pageData) {
      if (!Number.isInteger(pageData.page) || pageData.page < 1) {
        throw new Error("The cached response is missing its page number.");
      }

      await client.query(
        `INSERT INTO adverse_event_pages (rxcui, page, response)
         VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (rxcui, page)
         DO UPDATE SET response = EXCLUDED.response, fetched_at = NOW()`,
        [rxcui, pageData.page, JSON.stringify(pageData.response)],
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Database rollback failed:", rollbackError.message);
    }

    throw error;
  } finally {
    client.release();
  }
}

export default saveAdverseEvents;
