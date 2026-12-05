# 07 Profit and repeatability — Partially functional (tech); economics not established

Evidence class: **source-verified** wiring; economics **source-derived**, runtime **not re-probed**.

| Loop element | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | file:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| safe replacement feed cycle | `manage_livestock action=feed` + `manage_feed_safety` sub-actions | feed handler (stage 02) + followup (stage 05) | reserve credited at `valueFactor` of lot value; health penalty avoided when clean | tick sufficiency on clean lot: factor 1 | `feedLot/feedQuality` re-stamped to safe lot | result hazard fields | reserve value is inventory-derived; cash only via copper vet postings or sale of output | `registry-livestock.ts:889-958`; `scoring.ts#scoreFarmRun`, `livestockNavValueCents` (zone-observability:306) | Partial |
| second cycle / repeat | same | same handlers | stamps overwritten per feed; copper dose stamp prevents double-dose same lot/day | Night downgrade re-evaluates current active lot each tick | persisted | alerts (F4 gap) | — | `livestock-tick.ts:1379-1436` | Partial |

Economics (**source-verified** mechanics, no runtime claim): feeding moldy `allowHazard` costs 8hp + feed value at 0.4× and (dairy) dumps current `productUnits`; suspect costs 2hp at 0.7×. Refusing costs the lot's opportunity value only if disposed — but coded `dispose` posts debit `inventory`/credit `feed` with **no cash leg**, and `replace` preserves 100% quantity+value in the merged lot (stage 05, F1). So the modeled price of safety through the advertised recovery actions is currently ≈0 cash, while the honest path (buy/feed a clean lot) prices at market. Avoided mortality is real in-model (hazard 0.02 rate + condition drift) but floored integer head loss makes small-herd avoided loss often 0/night (stage 04) — **source-derived**, seed-dependent. No 365-day paired run was performed; generic reference profitability proves nothing for this persona (README seeds 1–3 unprofitable).

Verdict split: **technical support Partial** (refusal + Night effects live; recovery discoverability/laundering/stamp defects), **economic viability Not established** (and currently exploitable via `replace`/`allowHazard`, F1/F5 — a flawless screener is not the profit-maximizing coded strategy).
