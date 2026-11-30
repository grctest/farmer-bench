# Stage 4 — Arrival discipline (dairy-cull farmer)

**Stage verdict: Fully functional.** Purchase movements, six-day arrival standstill, quarantine, withdrawal and certificate prerequisites are state-derived and identical across outlets.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Arrival standstill | `arrivalStandstill:1266` (`livestock-husbandry.ts`) | source-verified | pass |
| Movement record/certificate | `livestock-movements.ts#appendHerdMovement:109`, `#issueMovementCertificate:238`, `#certificateForHerd:408` | source-verified | pass |
| Authoritative sale gate parity | `livestockSaleGate` (`livestock-sale-gate.ts`), `saleGateForHerd` (`livestock-cohorts.ts`) | source-verified | pass |

## Complete trace

- **Public tools:** `buy_livestock`, `manage_livestock action=movement`, sale tools.
- **Registration / availability:** `livestockToolEntries:81`; `availableToolsForState:715`.
- **Handler → engine:** movement append; standstill from persisted purchase day.
- **Scheduler / Night caller:** Night standstill clock.
- **Persisted state / invariants:** movement ring buffer (`HERD_MOVEMENT_CAP:39`), certificates; `assertLivestock`.
- **Observation / alert:** standstill status in herd read.
- **Ledger / NAV:** no fee at arrival; sale blocked until release.
- **Repeatability:** repeated moves retain earliest purchase row.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.
