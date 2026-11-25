# Stage 3 — Arrival control (biosecurity)

**Stage verdict:** Partially functional.

**Scope:** `buy_livestock` purchase movements into `arrivalStandstill`; `manage_livestock movement`/`movement_permit`/`movement_paperwork` certificate issuance; `unreported` moves, destination/contact exposure, evasion fines, certificate identity and quick-resale blocking.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/registry-livestock-followups.ts` (`movement` followups) | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`certificateId`, `unreported`, `toPremisesId`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to followup. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-followups.ts` (121–265) | source-verified | `issueMovementCertificate` + evasion pricing. |
| Engine mutation | `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`, `#issueMovementCertificate` (136), `#certificateForHerd`, `#HERD_MOVEMENT_CAP` (23) | source-verified | Cap eviction; caller id label. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/labor-system.ts` | source-verified | Arrival standstill counts down Nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Movement records bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts` (1265–1276) | source-verified | Arrival standstill alert enables `get_livestock_movements`. |
| Ledger / NAV / scoring | `src/farmbench/engine/compliance.ts#recordViolation`, `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Violation recorded; no deterministic fine. |

## Positive path

`buy_livestock` appends a `purchase` movement driving a six-day arrival standstill, and `issueMovementCertificate` refuses a certificate during standstill (livestock-movements.ts:136–182); `livestockSaleGate` blocks quick resale, and cap eviction is bounded at 256 movements.

## Negative / guard path

`issueMovementCertificate` intentionally permits an unreported move under a high-path-AI standstill, committing it and then calling `recordViolation` with `kind:'avian_evasion'` plus a deterministic exposure standstill on the contacted on-farm flock (followups.ts:197–260). The penalty is a lottery violation and exposure, not a bounded cash fine, so evasion is not deterministically priced.

## Findings

- BS-01 (High): unreported standstill evasion has no deterministic fine — [findings-and-fixes.md](findings-and-fixes.md).
