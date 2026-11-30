# Stage 4 — Control decision and economics

**Verdict: partially functional — engine-constant ladder (WD-04)** (source-verified). `weedToolDecision` and `WEED_TOOL_ECONOMICS:1428-1438` choose a legal, stage-appropriate tool (weeder 800¢/0.4 h, hoe 1,400¢/0.6 h, herbicide 2,800¢/0.1 h) and `weedPassChargeCents:1446` posts through a real work order; `field-work-resistance.ts` returns `RESISTANCE_LIMIT` at the gate. Advice and settlement agree, but no catalog row backs the price. Gates all PASS except Settled/durable PARTIAL. **Trace:** `scout_field` → spray/weeding order → `weedPassChargeCents` → ledger. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `RESISTANCE_LIMIT`. Open finding(s) carried here: `WD-04`. No runtime provider or full suite was run.
