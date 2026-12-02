import express from "express";



const router = express.Router();

//Added an endpoint to read a medication search query and return a response
router.get("/search", async(req, res) => {
    const query = req.query.q;
     
    //This checks if the query is a string and not empty
    //query means the name of the drug, but for the url it should come with ?q=drugname
    
    if (typeof query !== 'string' || query.trim() === ""){
        return res.status(400).json({error: "Please provide a medication name using q."});
    }
    //read and validate the requested page, users will be able to request results page by page
    const requestedPage = req.query.page;
    const page = requestedPage === undefined ? 1 : Number(requestedPage);
    
    //This checks if the page is a positive integer and not less than 1 like 0 or 1.5 or abc, if not it returns an error message
    if (!Number.isInteger(page) || page < 1) {
        return res.status(400).json({ error: "page must be a positive integer." });
    }
    //It should only return 20 results per page, so we set the page size to 20
    const pageSize = 20;
    
    //After ensuring the query is valid, we make a request to the RxNorm API to get the medication information

    const rxNormUrl = new URL("https://rxnav.nlm.nih.gov/REST/drugs.json");
    //We set the query parameter to the trimmed query value
    rxNormUrl.searchParams.set("name", query.trim());

    //We use a try-catch block to handle any errors that may occur during the request to the RxNorm API
    try {
        const rxNormResponse = await fetch(rxNormUrl);
        
        if (!rxNormResponse.ok) {
            return res.status(502).json({ error: "RxNorm could not complete the search." });
        }
        //We parse the response from the RxNorm API and extract the relevant medication information
        //We use await so that we can wait for the response to be returned before continuing with the code execution
        //if we didnt use await, the code would continue executing before the response is returned, which could lead to errors or unexpected behavior
        //we extract the conceptGroup from the response, which contains the medication information we need
        //we use flatMap to flatten the array of conceptGroups and extract the conceptProperties, which contain the medication details
        //we use map to create a new array of medication objects with the relevant information (rxcui, name, tty)

        const rxNormData = await rxNormResponse.json();
        const conceptGroups = rxNormData.drugGroup.conceptGroup ?? [];
        const medications = conceptGroups
            .flatMap((group) => group.conceptProperties ?? [])
            .map((medication) => ({
                rxcui: medication.rxcui,
                name: medication.name,
                tty: medication.tty,
            }));

        //Pagination logic to return a specific page of results based on the requested page number and page size
        const startIndex = (page - 1) * pageSize;
        const pagedMedications = medications.slice(startIndex, startIndex + pageSize);
        return res.json({
            query: query.trim(),
            page,
            pageSize,
            totalResults: medications.length,
            totalPages: Math.ceil(medications.length / pageSize),
            medications: pagedMedications,
            });
        } catch (error) {
            console.error("RxNorm request failed:", error);
            return res.status(502).json({ error: "Could not retrieve medication information." });
}
   
});


export default router;