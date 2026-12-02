import reactionOrganCategories from "../data/reactionOrganCategories.js";
import readAdverseEvents, {
  rememberAdverseEventPage,
} from "../db/readAdverseEvents.js";
import saveAdverseEvents from "../db/saveAdverseEvents.js";

const ocularRoutes = [
  "ophthalmic",
  "ocular",
  "ocular use",
  "eye drop",
  "conjunctival",
  "conjunctival use",
  "intraocular",
  "intraocular use",
  "intracameral",
  "intracameral use",
  "intracorneal",
  "intravitreal",
  "intravitreal use",
  "retrobulbar",
  "retrobulbar use",
  "subconjunctival",
  "subconjunctival use",
  "sunconjunctival",
  "sunconjunctival use",
  "subretinal",
  "subretinal use",
];

const ambiguousRoutes = [
  "topical",
  "other",
  "unknown",
  "n/a",
  "not applicable",
];

function classifyReaction(term) {
  if (typeof term !== "string") {
    return "unclassified";
  }

  const category = reactionOrganCategories.get(term.trim().toLowerCase());

  if (!category) {
    return "unclassified";
  }

  return category;
}

function classifyMedicationRoute(labels) {
  let foundRoute = false;
  let foundOcularRoute = false;
  let foundNonOcularRoute = false;
  let foundAmbiguousRoute = false;

  for (const label of labels) {
    if (!label.openfda || !label.openfda.route) {
      continue;
    }

    let labelRoutes = label.openfda.route;
    if (!Array.isArray(labelRoutes)) {
      labelRoutes = [labelRoutes];
    }

    for (const route of labelRoutes) {
      if (typeof route !== "string") {
        continue;
      }

      const cleanRoute = route.trim().replace(/\s+/g, " ").toLowerCase();
      if (!cleanRoute) {
        continue;
      }

      foundRoute = true;

      if (ocularRoutes.includes(cleanRoute)) {
        foundOcularRoute = true;
      } else if (
        ambiguousRoutes.includes(cleanRoute) ||
        cleanRoute.startsWith("topical ")
      ) {
        foundAmbiguousRoute = true;
      } else {
        foundNonOcularRoute = true;
      }
    }
  }

  if (!foundRoute || foundAmbiguousRoute) {
    return "unknown";
  }

  // Mixed ocular and non-ocular routes are uncertain, so do not guess.
  if (foundOcularRoute && foundNonOcularRoute) {
    return "unknown";
  }

  if (foundOcularRoute) {
    return "ophthalmic";
  }

  return "non_ophthalmic";
}

function filterEventsForRoute(events, medicationRoute) {
  if (medicationRoute !== "non_ophthalmic") {
    return events;
  }

  const filteredEvents = [];

  for (const event of events) {
    const filteredEvent = {
      reportId: event.reportId,
      receivedDate: event.receivedDate,
      serious: event.serious,
      reactions: [],
      unclassifiedReactions: [],
    };

    for (const reaction of event.reactions) {
      if (reaction.organCategory === "eye") {
        filteredEvent.reactions.push(reaction);
      } else if (reaction.organCategory === "unclassified") {
        filteredEvent.unclassifiedReactions.push(reaction);
      }
    }

    if (
      filteredEvent.reactions.length > 0 ||
      filteredEvent.unclassifiedReactions.length > 0
    ) {
      filteredEvents.push(filteredEvent);
    }
  }

  return filteredEvents;
}

async function getAdverseEvents(req, res) {
  const rxcui = req.params.rxcui;

  if (!/^\d+$/.test(rxcui)) {
    return res.status(400).json({ error: "RxCUI must contain digits only." });
  }

  const requestedPage = req.query.page;
  const page = requestedPage === undefined ? 1 : Number(requestedPage);

  if (!Number.isInteger(page) || page < 1) {
    return res.status(400).json({ error: "page must be a positive integer." });
  }

  // Keep each response small; openFDA uses skip to select the requested page.
  const pageSize = 20;
  const skip = (page - 1) * pageSize;
  const openFdaUrl = new URL("https://api.fda.gov/drug/event.json");
  openFdaUrl.searchParams.set(
    "search",
    `patient.drug.openfda.rxcui:${rxcui}`,
  );
  openFdaUrl.searchParams.set("limit", String(pageSize));
  openFdaUrl.searchParams.set("skip", String(skip));

  const shouldRefresh = req.query.refresh === "true";
  let savedData = {
    route: null,
    savedEvents: [],
    totalSavedReports: 0,
    cachedAt: null,
  };

  try {
    try {
      savedData = await readAdverseEvents(rxcui, page, pageSize);
    } catch (error) {
      console.error("Could not read saved adverse-event reports:", error);
      return res.status(500).json({
        error: "Could not read saved adverse-event reports.",
      });
    }

    if (!shouldRefresh) {
      if (savedData.response) {
        return res.json({
          ...savedData.response,
          cached: true,
          cacheSource: "openFDA page cache",
          cachedAt: savedData.cachedAt,
        });
      }

      if (savedData.savedEvents.length > 0) {
        const events = filterEventsForRoute(
          savedData.savedEvents,
          savedData.route || "unknown",
        );
        const cachedAt = savedData.cachedAt
          ? new Date(savedData.cachedAt).toISOString()
          : null;

        return res.json({
          rxcui,
          source: "OcuPharm saved reports",
          medicationRoute: savedData.route || "unknown",
          page,
          pageSize,
          totalReports: savedData.totalSavedReports,
          totalPages: Math.ceil(savedData.totalSavedReports / pageSize),
          returnedReports: events.length,
          events,
          cached: true,
          cacheSource: "saved reports",
          cachedAt,
        });
      }
    }

    let labelResponsePromise = null;
    if (!savedData.route) {
      const labelUrl = new URL("https://api.fda.gov/drug/label.json");
      labelUrl.searchParams.set("search", `openfda.rxcui:${rxcui}`);
      labelUrl.searchParams.set("limit", "100");
      labelResponsePromise = fetch(labelUrl);
    }

    const [labelResponse, response] = await Promise.all([
      labelResponsePromise || Promise.resolve(null),
      fetch(openFdaUrl),
    ]);

    if (response.status === 404) {
      return res.status(404).json({
        error: `No adverse-event reports found for RxCUI ${rxcui}.`,
      });
    }

    if (labelResponse && labelResponse.status !== 404 && !labelResponse.ok) {
      return res.status(502).json({
        error: "openFDA could not determine the medication route.",
      });
    }

    if (!response.ok) {
      return res.status(502).json({
        error: "openFDA could not complete the adverse-event search.",
      });
    }

    let medicationRoute = savedData.route || "unknown";
    if (labelResponse && labelResponse.status !== 404) {
      const labelData = await labelResponse.json();
      medicationRoute = classifyMedicationRoute(labelData.results);
    }

    const data = await response.json();
    // Return report summaries only; do not expose patient details or narratives.
    const allEvents = [];

    for (const event of data.results) {
      const eventSummary = {
        reportId: event.safetyreportid,
        receivedDate: event.receivedate,
        serious: event.serious,
        reactions: [],
      };

      let patientReactions = [];
      if (event.patient && Array.isArray(event.patient.reaction)) {
        patientReactions = event.patient.reaction;
      }

      for (const reaction of patientReactions) {
        const reactionSummary = {
          term: reaction.reactionmeddrapt,
          outcome: reaction.reactionoutcome,
          organCategory: classifyReaction(reaction.reactionmeddrapt),
        };

        eventSummary.reactions.push(reactionSummary);
      }

      allEvents.push(eventSummary);
    }

    const events = filterEventsForRoute(allEvents, medicationRoute);
    const responseData = {
      rxcui,
      source: "openFDA",
      medicationRoute,
      page,
      pageSize,
      totalReports: data.meta.results.total,
      totalPages: Math.ceil(data.meta.results.total / pageSize),
      returnedReports: events.length,
      events,
      cached: false,
      cacheSource: "openFDA",
      cachedAt: new Date().toISOString(),
    };

    try {
      await saveAdverseEvents(rxcui, medicationRoute, allEvents, {
        page,
        response: responseData,
      });
    } catch (error) {
      console.error("Could not save adverse-event reports:", error.message);
      return res.status(500).json({
        error: "Could not save adverse-event reports to the database.",
      });
    }

    rememberAdverseEventPage(rxcui, page, {
      route: medicationRoute,
      response: responseData,
      cachedAt: responseData.cachedAt,
      cacheSource: "openFDA",
    });

    return res.json(responseData);
  } catch (error) {
    console.error("openFDA adverse-event request failed:", error);
    return res.status(502).json({
      error: "Could not retrieve adverse-event reports from openFDA.",
    });
  }
}

export default getAdverseEvents;