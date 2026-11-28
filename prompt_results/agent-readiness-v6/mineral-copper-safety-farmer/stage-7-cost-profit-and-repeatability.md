# Stage 7 — Cost, profit, and repeatability (Not verifiable)

Mineral purchase/consumption, vet bills and herd NAV are real in source, but persona profitability needs an authorized counterfactual.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Settled | Pass | source-verified | mineral purchases via inventory, vet bills posted, `postLedgerEntry`, `scoreFarmRun`, `livestockNavValueCents` |
| Durable | Pass | source-verified | `assertStateInvariants` bounds treatment/notice ids and cash/ledger; second dosing cycle available |
| Economical | Not verifiable | committed-artifact | no mineral lens in `docs/reference/scripted-year-baseline.json#lensCounterfactuals`; seeds 1–3 unprofitable (`README.md:3`) |

## Trace

A second dosing cycle works after inventory debit and withdrawal elapse. MN-01/MN-02 are correctness/drift issues, not blockers. No fixed-seed balanced-vs-deficiency-vs-copper counterfactual exists, so economic viability is not established at runtime.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Cash/NAV settle | source-verified | `engine/ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `zone-observability.ts#livestockNavValueCents` |
| No counterfactual | committed-artifact | baseline lens set; `README.md:3` |

Finding MN-03 (low). No runtime probe.
