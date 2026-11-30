# Gate 9 — Settled and durable (cover mix)

Seed, labour, service credit, N/quality/weed effects and NAV post once and survive replay and rollover, subject to the unconfirmed credit watermark.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | All charging verbs validate args before any mutation. | `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Registration/availability predicate | Duplicate submissions are deduplicated at the work-order layer. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Single completion entry settles each interseed/terminate order; `terminateIntercrop` settles the kill once. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Engine mutation | N credit banks once per crop-year via the legume-credit path; weed/quality effects apply once to the follower. | `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` |
| Scheduler/Night caller | Duplicate termination completion and reflection retry are idempotent (caller-unconfirmed for the credit watermark; see findings). | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Persisted state | Watermark, seedbank, residue and ledger persist across replay. | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |
| Observation/alert | Settlement notices reference the credit, not mutable projections. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Re-work charges post once alongside the original input charges. | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | No ticket path exists for a null-price lot. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | `postLedgerEntry` appends once; `computeNav` and `forcedLiquidationNav` read persisted truth; invariants hold. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Partially functional
Evidence class: source-verified
