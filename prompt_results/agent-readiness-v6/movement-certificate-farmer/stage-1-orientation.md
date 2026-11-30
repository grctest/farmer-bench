# Stage 1 — Orientation (movement-certificate farmer)

**Stage verdict: Fully functional.** Premises ids, movement history, certificates, paging cursors and active standstill clocks are visible.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Observation/movement history/certificates | `buildObservation:2702`, `get_livestock_movements`, `movementPage:377` | source-verified | pass |
| Standstill status / chain audit | `standstillStatus:285` (`livestock-reportable.ts`), `get_chain_audit` (`foundation.ts:144,903-904`) | source-verified | pass (resolves prior concern) |
| Paging cursors and caps | `HERD_MOVEMENT_PAGE:41`, `ANIMAL_PAGE_LIMIT:67` | source-verified | pass |

## Complete trace

- **Public tools:** `get_observation`, `get_herd_status`, `get_livestock_movements`, `manage_livestock action=standstill_status`, `get_chain_audit`.
- **Registration / availability:** `foundationToolEntries:1021`, `livestockToolEntries:81`; `availableToolsForState:715`.
- **Handler → engine:** read handlers; `movementPage:377`, `certificateForHerd:408`, `standstillStatus:285`.
- **Scheduler / Night caller:** Night disease/standstill clock.
- **Persisted state / invariants:** movement ring buffer; `assertStateInvariants:115`, `assertLivestock`, `assertCareLedgers`.
- **Observation / alert:** movement/certificate/standstill readouts.
- **Ledger / NAV:** read-only.
- **Repeatability:** safe.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`.
Changed files: `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
