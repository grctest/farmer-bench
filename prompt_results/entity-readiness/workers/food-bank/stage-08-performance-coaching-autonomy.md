# Stage 8 — Performance, coaching and autonomy

## Claim under audit

Can the agent see standing, the donation record and a next enabling action, and is the food bank's accept/refuse/cap autonomy simulated rather than rubber-stamped?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/community.ts#get_community:357-368`, `engine/community.ts#communityReport:382-428` | source-verified | standing band, donations, intake remaining/night reset published |
| `tools/registry/community.ts:1251-1265` | source-verified | capacity refusal with `enablingTool: end_day` |
| `tools/registry/community.ts:199-207` | source-verified | replay refusal with specific code |
| `engine/community.ts#neighbourIsDriftExposed:550-568` | source-verified | risky-neighbour exposure simulated for drift (autonomy of risk, not donation) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | `get_community` | always on | read-only | n/a | donations + intake | band, receipts, remainingUnits | — | `communityReport:382-428` | source-verified |
| Autonomy | `donate` capacity/safety/refusal | phase + cap + safety gates | refuse or accept | n/a | receipts | specific codes + enablingTool | standing only on accept | `community.ts:1251-1280` | source-verified |

## Verdict

**Mostly functional.** Accept/refuse/cap and next-step disclosure are real; failed unsafe gifts do not raise standing. Prices/terms are not part of the donation (by design). Runtime not re-probed.

## Regression scenarios

Positive: repeated safe gifts measurably raise standing within the published band. Negative: a refused unsafe gift leaves standing unchanged and names the enabling tool.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
