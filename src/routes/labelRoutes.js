import express from "express";



const router = express.Router();

//this endpoint retrieves FDA label information for a specific medication based on its RxCUI (RxNorm Concept Unique Identifier)
router.get("/:rxcui/labels", async (req, res) => {
  const rxcui = req.params.rxcui;
    //this is to ensure only digits are allowed in the rxcui parameter, if not it returns an error message
  if (!/^\d+$/.test(rxcui)) {
    return res.status(400).json({ error: "RxCUI must contain digits only." });
  }
  //this opens a connection to the openFDA API to retrieve label information for the specified RxCUI and limit the results to 100 labels
  const openFdaUrl = new URL("https://api.fda.gov/drug/label.json");
  openFdaUrl.searchParams.set("search", `openfda.rxcui:${rxcui}`);
  openFdaUrl.searchParams.set("limit", "100");

  try {
    const response = await fetch(openFdaUrl);

    if (response.status === 404) {
      return res.status(404).json({ error: `No FDA labels found for RxCUI ${rxcui}.` });
    }

    if (!response.ok) {
      return res.status(502).json({ error: "openFDA could not complete the label search." });
    }

    const data = await response.json();

    
    // FDA label sections vary, so these fields may be absent

    const labels = data.results.map((label) => ({
        rxcui,
        indicationsAndUsage: label.indications_and_usage,
        warnings: label.warnings,
        dosageAndAdministration: label.dosage_and_administration,
        contraindications: label.contraindications,
        adverseReactions: label.adverse_reactions,
        drugInteractions: label.drug_interactions,
        overdosage: label.overdosage,
        useInSpecificPopulations: label.use_in_specific_populations,
        storageAndHandling: label.storage_and_handling,
        howSupplied: label.how_supplied,
    }));
    
    return res.json({
        rxcui,
        source: "openFDA",
        totalResults: data.meta.results.total,
        returnedResults: labels.length,
        labels,
    });
} catch (error) {
    console.error("openFDA label request failed:", error);
    return res.status(502).json({ error: "Could not retrieve label information from openFDA." });
  }
});

export default router;