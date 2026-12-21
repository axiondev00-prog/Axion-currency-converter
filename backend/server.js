import express from "express";
import cors from "cors";
import cron from "node-cron";

const app = express();
app.use(cors());

let cache = { rates: null, updatedAt: null, base: "USD" };

async function refreshRates() {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    const data = await res.json();
    if (data.result !== "success") throw new Error("Provider error");
    cache = { rates: data.rates, updatedAt: new Date().toISOString(), base: "USD" };
    console.log("Rates updated:", cache.updatedAt);
  } catch (err) {
    console.error("Refresh failed, keeping old rates:", err.message);
  }
}

await refreshRates();                      // load on startup
cron.schedule("0 * * * *", refreshRates);  // then every hour

app.get("/api/rates", (req, res) => {
  if (!cache.rates) return res.status(503).json({ error: "Rates unavailable" });
  res.json(cache);
});

app.get("/api/convert", (req, res) => {
  const { from, to, amount } = req.query;
  const amt = parseFloat(amount);
  if (!cache.rates || !cache.rates[from] || !cache.rates[to] || isNaN(amt)) {
    return res.status(400).json({ error: "Invalid input" });
  }
  const result = (amt / cache.rates[from]) * cache.rates[to];
  res.json({ from, to, amount: amt, result, updatedAt: cache.updatedAt });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));