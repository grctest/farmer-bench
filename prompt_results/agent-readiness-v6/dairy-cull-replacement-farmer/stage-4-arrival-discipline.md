# Stage 4 — Arrival discipline

**Gate verdict: Fully functional** (source-verified). Purchase movements, a six-day arrival standstill, quarantine, withdrawal, and movement-certificate prerequisites are enforced in one authoritative gate shared by every live/product outlet.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| One authoritative sale gate: standstill → quarantine → material-vector → control zone → withdrawal → deadstock → certificate → maturity | source-verified | `engine/livestock-sale-gate.ts#livestockSaleGate` (line 471); order documented at lines 466-469 |
| Six-day arrival standstill derived from persisted movements/purchaseOnFile | source-verified | `engine/livestock-husbandry.ts#ARRIVAL_STANDSTILL_DAYS` = 6 (line 1363), `arrivalStandstill` (1378), called at `livestock-sale-gate.ts:516-530` |
| Movement certificate prerequisite state-derived | source-verified | `livestock-sale-gate.ts:687-697` `certificateForHerd(herd, ordinal)`; `engine/livestock-movements.ts#issueMovementCertificate` (line 258); `IGNORED_MOVEMENT_CLEAR_FLAGS` reported not honoured |
| Quarantine (disease + bought-in + material-vector) blocks sale | source-verified | `livestock-sale-gate.ts:531-592` |
| Withdrawal gate uses last treatment clock, scoped by animalIds | source-verified | `engine/livestock-health.ts#checkLivestockSaleAllowed`/`withdrawalTicksRemaining`; `livestock-sale-gate.ts:648-666` via `saleGateForHerd` |
| Earliest purchase proof preserved under cap | source-verified | `livestock-movements.ts#appendHerdMovement` (line 166-180), `HERD_MOVEMENT_CAP`=256 (57) |
| Caller clearance flags cannot clear a gate | source-verified | `IGNORED_MOVEMENT_CLEAR_FLAGS` (`livestock-movements.ts`); `LivestockSaleGateInput` has no `code`/clear flag (sale-gate.ts:269-285) |
| Evasion fine posted once, not a free move | source-verified | `livestock-sale-gate.ts#postEvasionFine` (339), `movementEvasionFromHerd` (740), `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` (95) |

## Complete trace

- **Public tools / schema.** `manage_livestock action:movement` (certificate fields `certificateId`, `toPremisesId`, `counterpartyId`, `unreported`); `quarantine_herd`; `manage_livestock action:standstill_status`; `get_livestock_movements` (paged, cap 50 rows).
- **Registration / availability.** `manage_livestock` order 81 (`livestock.ts:92`), `quarantine_herd` order 81.12 (gated on existing herd).
- **Handler / engine mutation.** `livestockSaleGate` is called by every mutation outlet (see stage 5); it posts the evasion fine once via ledger once-key and returns `state` for the dispatcher to commit.
- **Scheduler / Night caller.** `withdrawalTicksRemaining` is clock-based; Night `advanceHerdForTick` stamps disease/quarantine and clinical sickness; movement certificates are decision-time.
- **Persisted state / invariants.** `herd.movements` (cap 256), `quarantineUntilDay`, `clinicalSick`, `materialVectorEpisodeIds`, `livestockEvasionFines`; `assertStateInvariants` and `assertLivestock` validate shapes.
- **Observation / alert.** `get_herd_status` publishes `movements` count, `certifications`, `standstill`, `withdrawal` with blocking treatment and days; `SalesObservation.disposal` publishes disposal deadlines.
- **Ledger / NAV.** Evasion fine debits `fines`, credits `cash` or `accounts_payable`, with `finance.cashCents` re-derived from journal; once-key `settlement:livestock-evasion-fine:<movementId>`.
- **Exact source symbols.** `livestock-sale-gate.ts#livestockSaleGate`, `livestock-husbandry.ts#arrivalStandstill`, `livestock-movements.ts#issueMovementCertificate`, `livestock-health.ts#checkLivestockSaleAllowed`.

**Gates:** Exposed ✓, Reachable ✓, Executed ✓, Effective ✓, Observable ✓, Settled ✓, Repeatable ✓.

No open finding originates in this stage. F2 (stage 5) concerns the *recovery hint* for the deadstock branch of this same gate, not the gate's blocking behavior.
