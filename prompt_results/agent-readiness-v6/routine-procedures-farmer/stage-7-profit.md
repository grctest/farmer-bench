# Stage 7 — Profit (Not verifiable)

Procedure economics are real in source, but persona profitability needs an authorized counterfactual.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Settled | Pass | source-verified | per-head fee debited once, cash derived from ledger; NAV includes herd value via `scoreFarmRun` |
| Durable | Pass | source-verified | invariants assert cash/ledger agreement and procedure cap (`invariants-extra.ts`) |
| Economical | Not verifiable | committed-artifact | reference seeds 1–3 unprofitable (`README.md:3`); no routine-vs-skip lens in baseline |

## Trace

Skilled vs under-skilled differs in qualification gating (stage 2), and complications add cash/withdrawal (stage 6), but no fixed-seed lens isolates the care-vs-skip delta. The published lens set has no routine-procedure entry (committed-artifact). Because RP-01 blocks the price channel, a clean history cannot currently improve realized sale price — source-verified, though the arithmetic delta is not a runtime claim.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Fees and cash settle | source-verified | `engine/routine-husbandry.ts#applyRoutineProcedure`, `engine/ledger.ts#postLedgerEntry` |
| No persona counterfactual | committed-artifact | `docs/reference/scripted-year-baseline.json#lensCounterfactuals`; `README.md:3` |

Finding RP-04 (low). No runtime probe.
