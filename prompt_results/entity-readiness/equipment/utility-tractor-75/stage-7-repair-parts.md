# Stage 7 — Repair and parts — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `repair_machine` quotes via `repairQuoteCents`/`repairNetNavCents` | `machinery-repair.ts#repairToolEntries:44`; `machinery.ts:855,912` |
| source-verified: downtime 2/4 days + parts delay 0 in stock / 5 peak / 2 otherwise −1 express −1 yard, floor 1 | `machinery.ts#repairDowntimeDays:824-853`, `#repairPartsDelayDays:810` |
| source-verified: express 1.5×; yard half cash quote + spare-parts lot + skill ≥0.5 worker for 4 crew-hours | `machinery.ts:858-885`; `entity-readiness-implementation.md:39-43` |
| source-verified: NAV debits true cost once | `machinery.ts#repairNetNavCents:912`; stable full-condition basis :400,477 |

## Full implementation trace

**Public tool/action.** `repair_machine` (`machinery-repair.ts:44`), shop jobs.

**Registration/availability.** Repair tool provider-visible; yard/express paths gated on parts and labour.

**Handler → engine mutation.** `repairQuoteCents` computes cash quote; `repairNetNavCents` debits NAV once; `outOfService` cleared and service/odometer clocks reset (`entity-readiness-implementation.md:95` in machinery-labor).

**Scheduler/Night.** Shop completion clears service state at Night.

**Persisted state/invariants.** Repair stamp, condition, cash, NAV basis persist.

**Observation/alert.** Status and `get_upkeep` disclose repair state.

**Ledger/NAV/settlement.** One balanced posting; no double NAV from a low-condition basis.

## Conclusion

Repair and parts economics are persisted and caller-proof. Evidence class: **source-verified**; no dispatcher probe.
