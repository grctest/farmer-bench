# Stage 7 — Repair and parts — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `repair_machine` via `repairQuoteCents`/`repairNetNavCents` | `machinery-repair.ts:44`; `machinery.ts:855,912` |
| source-verified: downtime 2/4 + parts 0/5/2 −1 express −1 yard, floor 1 | `machinery.ts#repairDowntimeDays:824-853`, `#repairPartsDelayDays:810` |
| source-verified: express 1.5×; yard half quote + spare-parts lot + skill ≥0.5/4 crew-hours | `machinery.ts:858-885` |
| source-verified: NAV debits true cost once | `machinery.ts#repairNetNavCents:912`; stable basis :400,477 |

## Full implementation trace

**Public tool/action.** `repair_machine` (`machinery-repair.ts:44`), shop jobs.

**Registration/availability.** Repair tool provider-visible; yard/express paths gated on parts and labour.

**Handler → engine mutation.** `repairQuoteCents` computes cash quote; `repairNetNavCents` debits NAV once; `outOfService` cleared and clocks reset.

**Scheduler/Night.** Shop completion clears service state at Night.

**Persisted state/invariants.** Repair stamp, condition, cash, NAV basis persist.

**Observation/alert.** Status and `get_upkeep` disclose repair state.

**Ledger/NAV/settlement.** One balanced posting; no double NAV from low-condition basis.

## Conclusion

Repair and parts economics are persisted and caller-proof. Evidence class: **source-verified**; no dispatcher probe.
