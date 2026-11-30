# Stage 4 — Standstill and quarantine (movement-certificate farmer)

**Stage verdict: Fully functional.** Reportable-disease orders block movement and sales, rejection is non-destructive, recovery is observable, and the `unreported:true` path is a guarded violation with a persisted marker.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Reportable orders / standstill days | `REPORTABLE_STANDSTILL_DAYS:48`, `orderStandstill:201`, `standstillStatus:285`, `insideControlZone:139` (`livestock-reportable.ts`) | source-verified | pass |
| Night disease clock / quarantine | `checkLivestockSaleAllowed:92`, `livestockSaleGate` quarantine branch | source-verified | pass |
| Guarded `unreported` path with persisted marker | `issueMovementCertificate:238` writes `evasionMarker`; `movementEvasionFromHerd:453` reads it | source-verified | pass |

## Complete trace

- **Public tools:** `manage_livestock action=report_disease|reportable_disease|disease_order`, `standstill_status`, sale tools.
- **Registration / availability predicate:** `livestockToolEntries:81`; `availableToolsForState:715`.
- **Handler → engine:** order persists standstill/control zone; sale gate reads it.
- **Scheduler / Night caller:** Night disease/order clock; HPAI zone added at `livestock-sale-gate.ts` control-zone branches.
- **Persisted state / invariants:** disease/evasion state; `assertStateInvariants:115`.
- **Observation / alert:** standstill/quarantine readouts with enabling tool.
- **Ledger / NAV:** rejection non-destructive; no posting.
- **Repeatability:** recovery after order expiry.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`.
Changed files: `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
