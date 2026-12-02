import app from "./app.js";

//Declaring the port it would run on
const PORT = 3000;

app.listen(PORT, () => {
    console.log(`OcuPharm API is running on port ${PORT}`)
});
