import { useCallback, useEffect, useMemo, useState } from "react";
import logo from "./assets/axion_logo.png";

const API = import.meta.env.VITE_API_URL || "";

const QUICK_PAIRS = [
  ["USD", "NGN"],
  ["EUR", "NGN"],
  ["GBP", "NGN"],
  ["USD", "EUR"],
  ["GBP", "USD"],
  ["USD", "JPY"],
];

let names = null;
try {
  names = new Intl.DisplayNames(["en"], { type: "currency" });
} catch {
  names = null;
}
const nameOf = (code) => {
  try {
    return names?.of(code) || code;
  } catch {
    return code;
  }
};

function formatNumber(n) {
  if (!isFinite(n)) return "—";
  const digits = Math.abs(n) < 1 ? 6 : 2;
  return n.toLocaleString(undefined, { maximumFractionDigits: digits });
}

function Logo({ height = 40 }) {
  return (
    <img
      src={logo}
      alt="Axion logo"
      className="logo-img"
      style={{ height }}
    />
  );
}

function Splash({ error, onRetry }) {
  return (
    <div className="splash">
      <div className="splash-logo">
        <span className="ring" />
        <Logo height={130} />
      </div>
      <h1 className="splash-title">Axion</h1>
      <p className="splash-sub">Currency Converter</p>
      {error ? (
        <div className="splash-error">
          <p>{error}</p>
          <button className="btn" onClick={onRetry}>Try again</button>
        </div>
      ) : (
        <div className="bar"><span /></div>
      )}
    </div>
  );
}

export default function App() {
  const [rates, setRates] = useState(null);
  const [updatedAt, setUpdatedAt] = useState("");
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [splashDone, setSplashDone] = useState(false);

  const [amount, setAmount] = useState("1");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("NGN");

  const loadRates = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`${API}/api/rates`);
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      const data = await res.json();
      setRates(data.rates);
      setUpdatedAt(data.updatedAt);
      setError("");
    } catch {
  setError("Rates are temporarily unavailable. Please try again shortly.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRates();
    const id = setInterval(loadRates, 5 * 60 * 1000); // auto-refresh every 5 min
    const t = setTimeout(() => setSplashDone(true), 1500); // brand splash minimum
    return () => {
      clearInterval(id);
      clearTimeout(t);
    };
  }, [loadRates]);

  const codes = useMemo(() => (rates ? Object.keys(rates).sort() : []), [rates]);

  if (!rates || !splashDone) {
    return <Splash error={!rates ? error : ""} onRetry={loadRates} />;
  }

  const amt = parseFloat(amount);
  const validAmt = !isNaN(amt) && amt >= 0;
  const unitRate = (1 / rates[from]) * rates[to];
  const result = validAmt ? amt * unitRate : NaN;

  return (
    <div className="page">
      <header className="header">
        <Logo height={42} />
        <div>
          <div className="brand">Axion</div>
          <div className="brand-sub">Currency Converter</div>
        </div>
      </header>

      <main className="card">
        <div className="field">
          <label htmlFor="amount">Amount</label>
          <input
            id="amount"
            type="number"
            min="0"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div className="selectors">
          <div className="field">
            <label htmlFor="from">From</label>
            <select id="from" value={from} onChange={(e) => setFrom(e.target.value)}>
              {codes.map((c) => (
                <option key={c} value={c}>{c} · {nameOf(c)}</option>
              ))}
            </select>
          </div>

          <button
            className="swap"
            aria-label="Swap currencies"
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
          >
            ⇄
          </button>

          <div className="field">
            <label htmlFor="to">To</label>
            <select id="to" value={to} onChange={(e) => setTo(e.target.value)}>
              {codes.map((c) => (
                <option key={c} value={c}>{c} · {nameOf(c)}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="result">
          <div className="result-label">
            {validAmt ? `${formatNumber(amt)} ${nameOf(from)} =` : "Enter a valid amount"}
          </div>
          <div className="result-value">
            {validAmt ? formatNumber(result) : "—"} <span>{to}</span>
          </div>
          <div className="result-rate">
            1 {from} = {formatNumber(unitRate)} {to}
            <span className="dot">•</span>
            1 {to} = {formatNumber(1 / unitRate)} {from}
          </div>
        </div>

        <div className="quick">
          <div className="quick-title">Popular pairs</div>
          <div className="chips">
            {QUICK_PAIRS.filter(([a, b]) => rates[a] && rates[b]).map(([a, b]) => (
              <button
                key={a + b}
                className={"chip" + (a === from && b === to ? " active" : "")}
                onClick={() => {
                  setFrom(a);
                  setTo(b);
                }}
              >
                {a} → {b}
              </button>
            ))}
          </div>
        </div>

        <div className="footer-row">
          <div className="updated">
            <span className="live" />
            Updated {new Date(updatedAt).toLocaleString()}
          </div>
          <button className="btn ghost" onClick={loadRates} disabled={refreshing}>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </main>

      <footer className="credit">
        Developed and Designed by{" "}
        <a href="https://devaxion.vercel.app" target="_blank" rel="noreferrer">
          AxionDev
        </a>
        <br />
        Rates by{" "}
        <a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">
          ExchangeRate-API
        </a>
        .
      </footer>
    </div>
  );
}