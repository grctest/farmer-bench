# 13 Stage 7 — Profit and repeatability
Source-only; seed 1 frame, 365 d, runtime not re-probed.

| Check | Source trace | Symbol | Verdict |
|---|---|---|---|
| Costs post once | buy (catalog price + 3-d reserve, lat tool-plumbing:23), feed draw, treatments, pen remediation fee, processing capital/energy/labour in `processValueAddedBatch` profile, sale cash via `postLedgerEntry` + `accountBalanceCents` sync pattern seen across handlers (e.g. registry-livestock.ts:3240-3243) | `postLedgerEntry` ledger.ts; `createFinanceSystem` finance-system.ts in tick systems.ts:205 | Settled: pass (source pattern) |
| NAV includes herd/inventory/structures/receivables | `computeDetailedNav`/`scoreFarmRun` scoring.ts (prompt-cited; grep-verified names) + processor receivable from stage 6; structures resale basis in build paths | `scoring.ts#scoreFarmRun`, `#computeDetailedNav` | Durable: partial — NAV composition traced, exact bucket arithmetic for swine receivables **Not verifiable** without line-reading scoring.ts (not done); no contrary evidence found |
| Invariants survive tick/year | `runTick` asserts `assertStateInvariants` tick.ts:116-118 every tick; `assertLivestock` invariants-livestock.ts (prompt-cited) | `assertStateInvariants`, `assertLivestock` | pass (source) |
| Repeat cycle | 120-d grow-out → sale → restock fits 365 d ≥2 cycles arithmetically; breeding path 240+114 d fits once from adult sow | growth curve livestock-growth.ts:75-86; BREEDING_WINDOWS :46 | Repeatable (arithmetic): pass; runtime: not probed |
| Rejection safety | gate blocks return prior/gate state without head/cash movement (depth auction :283-301, markets processor :1253-1279); caller price → INVALID_SALE non-destructive sales.ts:447-456 | gate outcomes | pass (source) |
| Profitability | **No swine run executed.** Committed-artifact README:3 scripted crop/layer driver loses on seeds 1–3 — different persona, proves nothing either way for swine. Curing line economics are engine constants (capital 6.8M c) that a small herd cannot amortise in one batch — advisory only. | — | **Economic: Not verifiable** |

Verdict propagation: technical Partially functional; economic Not verifiable. Neither generic reference profit nor seed-1 assumption is used.
