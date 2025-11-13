const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const XLSX = require("xlsx");

const app = express();
app.use(cors());
app.use(bodyParser.json());

const PORT = 5000;

// ------------------- READ EXCEL DATA -------------------
const workbook = XLSX.readFile("./SampleData.xlsx");
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];
const data = XLSX.utils.sheet_to_json(sheet);

console.log(`✅ Excel data loaded successfully: ${data.length} rows`);

// ------------------- HELPER FUNCTIONS -------------------
function getCategoryData(category) {
  return data
    .filter((row) => row.Category === category)
    .map((row) => ({
      year: row.Year,
      value: Number(row.Value || row.Sales || 0),
    }));
}

// ------------------- BASIC TEST ROUTE -------------------
app.get("/", (req, res) => {
  res.send("✅ API is running successfully!");
});

// ------------------- CHART DATA ROUTE -------------------
app.get("/api/data", (req, res) => {
  const category = req.query.category;

  if (!category) {
    return res.status(400).json({ error: "Please provide a category" });
  }

  const chartData = getCategoryData(category);

  if (!chartData.length) {
    return res.status(404).json({ error: "No data found for this category" });
  }

  res.json({ category, chartData });
});

// ------------------- SIMPLE AI-LIKE QUERY ROUTE -------------------
app.post("/api/ai", (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: "Query text is required" });

  // extract year and category from user input
  const yearMatch = query.match(/\b(20\d{2})\b/);
  const year = yearMatch ? parseInt(yearMatch[1]) : null;

  const categoryMap = {
    "passenger vehicles": "Passenger Vehicles",
    "commercial vehicles": "Commercial Vehicles",
    mining: "Mining",
    manufacturing: "Manufacturing & Construction",
    construction: "Manufacturing & Construction",
    agriculture: "Agriculture",
    others: "Others",
  };

  let category = "Passenger Vehicles";
  for (let key in categoryMap) {
    if (query.toLowerCase().includes(key)) {
      category = categoryMap[key];
      break;
    }
  }

  const filteredData = getCategoryData(category);

  let responseData = filteredData;
  if (year) {
    responseData = filteredData.filter((d) => d.year === year);
  }

  const total = responseData.reduce((sum, d) => sum + d.value, 0);

  const answer = year
    ? `Total sales in ${year} for ${category} is ${total.toLocaleString()} units.`
    : `Total sales for ${category} is ${total.toLocaleString()} units.`;

  res.json({
    category,
    chartData: filteredData,
    answer,
  });
});

// ------------------- START SERVER -------------------
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
