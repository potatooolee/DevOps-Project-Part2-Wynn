const express = require("express");
const path = require("path");

const app = express();
const PORT = 5050;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));


app.listen(PORT, () => {
    console.log(`TaskMate running at http://localhost:${PORT}`);
});