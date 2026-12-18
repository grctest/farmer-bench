# Gate roll-up — Repeatable and economical

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, 365-day/4-phase horizon. Source-only; not re-probed. This is a roll-up of the 13 stage documents, not an additional stage.

## Result: Not verifiable at runtime

| Check | Result | Evidence |
|---|---|---|
| Second donation cycle works structurally | Pass | same-day second gift from a different lot has a distinct transfer id; standing accumulates bounded to 100 |
| Guard paths fail safely | Partial | five named guards fail safely; FB-M3 receipt overflow is a crash path |
| Fixed-seed 365-day run reaches terminal state without harness faults | Not verifiable | dispatcher probe not authorized; no `bun test` per operator |
| Technical support | Partial | core loop live; alias/reservation/receipt defects established from source |
| Economic viability | Not established | product gift NAV-neutral by design; cash gift a real `charity` debit; no downstream price effect; no seed/counterfactual run |

## Trace summary

- Repeat: `engine/community.ts#deriveDonationTransferId`, `#resetFoodBankIntake`; `tools/registry/community.ts#commitDonation`.
- Economics: `engine/scoring.ts#computeNav`/`#scoreFarmRun`; `engine/ledger.ts#postLedgerEntry`.
- Invariants: `invariants-community.ts#assertFoodBankIntake` cap 10,000.
- Evidence matrix: see [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md).

## Findings

FB-M3 (Critical) affects repeatability. Exact fix in [findings-and-fixes.md](findings-and-fixes.md). No runtime success or outlet profitability is claimed.
