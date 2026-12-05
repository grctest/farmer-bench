# Stage 7 — Profit

**Gate verdict: not verifiable.**

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Scoring | `scoreFarmRun` (`scoring.ts:1033`), `computeNav` (`:782`), dual holding/forced bases | source-verified |
| Terminal gate | `bankruptcyReason` is the single terminal authority (`lat.md/finance.md#Obligations, tax, and bankruptcy`) | source-verified |
| Reference economics | `README.md:3`: scripted reference unprofitable on seeds 1–3 (−23,045,970 / −27,508,202 / −16,597,981 cents) | committed-artifact |
| Persona margin | No combine-settings persona run exists; the reference driver does not tune machines | historical |
| Repeatability | A second harvest/settings cycle was not executed | historical |

## Assessment

- **Technical support:** stages 1–6 trace end to end, with the settings/header delivery gap (V32-01, V32-04) and the dual loss formulas (V32-02) as the open technical items.
- **Economic viability:** not established. The engine does price wrong settings (rotor loss, cracked dockage), wrong headers (18% + 5%), rocks (25,000c + downtime) and poor timing (moisture/shatter/delay), so the *direction* of the incentives is source-verified; whether a tuned machine out-earns the baseline at any fixed seed is unmeasured. No generic reference profitability is assumed.
