const express = require("express");
const cors = require("cors");
const analyzeRoute = require("./routes/analyze");

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: process.env.JSON_LIMIT || "25mb" }));

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "ui-intelligence-agent-backend",
    timestamp: new Date().toISOString()
  });
});

app.use("/analyze", analyzeRoute);

app.use((error, _req, res, _next) => {
  console.error("[backend:error]", error);
  res.status(error.statusCode || 500).json({
    ok: false,
    error: error.message || "Internal server error"
  });
});

app.listen(port, () => {
  console.log(`UI Intelligence backend running on http://localhost:${port}`);
});
