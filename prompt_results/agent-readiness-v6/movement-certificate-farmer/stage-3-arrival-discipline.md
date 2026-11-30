# Stage 3 — Arrival discipline (movement-certificate farmer)

**Stage verdict: Fully functional.** Purchases/introductions create movement records, the six-day arrival standstill is state-derived, and release is identical across outlets.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Six-day arrival standstill | `arrivalStandstill:1266` (`livestock-husbandry.ts`) | source-verified | pass |
| Purchase-record requirement and certificate timing | `issueMovementCertificate:238`, `certificateForHerd:408` | source-verified | pass |
| Release path / all-outlet parity | `livestockSaleGate` with standstill branch | source-verified | pass |

## Complete trace

- **Public tools:** `buy_livestock`, `manage_livestock action=movement`, sale tools.
- **Registration / availability:** `livestockToolEntries:81`; `availableToolsForState:715`.
- **Handler → engine:** movement record stamps arrival day; standstill computed from persisted day.
- **Scheduler / Night caller:** Night standstill clock.
- **Persisted state / invariants:** movement rows; `assertLivestock`.
- **Observation / alert:** standstill status and enabling tool on rejection.
- **Ledger / NAV:** sale blocked until release; no fee at arrival.
- **Repeatability:** repeated moves retain needed proof.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`.
Changed files: `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
