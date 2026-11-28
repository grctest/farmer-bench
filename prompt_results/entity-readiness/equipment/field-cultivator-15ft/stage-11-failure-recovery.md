# Stage 11: Failure modes and recovery — Field cultivator (15 ft)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `field_cultivator_15ft`, tillage, tier T1, operation(s) `till`, 150 hp tractor, 4.6 m, width-derived (acres_per_hour null), 0 days (yard-immediate) lead, 1,200,000¢ new / 630,000¢ used / 27,000¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | All refusals are tool result codes registered in `TOOL_RESULT_CODES`; domain rejections map to `rejected`, not harness faults. | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` | source-verified |
| Reachable | Guard set: T2/certification, underpowered tractor, untrafficable/frozen field, empty consumable, overdue calibration, grounded/broken machine, cold start, rejected repair, failed auction. | `src/farmbench/engine/scheduler/machine-capability.ts; src/farmbench/tools/registry-work-orders.ts` | source-verified |
| Executed | Rejections are specific and non-destructive: no stand, no cash and no partial work order is created on a refused bind. | `src/farmbench/tools/registry-work-orders.ts:2130-2165` | source-verified |
| Effective | Retry rebinds tractor/implement/operator through `configure_machine`/`schedule_work` without double-charging; idempotent notice ids prevent duplicate alerts. | `src/farmbench/core/ids.ts#uniqueNoticeId` | source-verified |
| Observable/recoverable | `noticeEnablingTool` publishes the next enabling tool on each actionable alert. | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified |
| Settled/durable | `assertStateInvariants` holds across every failure and retry; no money mint or duplicated asset. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Catalog literals, price/lead/hp/width/capacity | committed-artifact + source-verified | read from `src/farmbench/catalog/data/equipment.json` through `parseEquipmentCatalog` |
| Handler → engine → Night → observation → ledger → invariant chain | source-verified | direct reads of the files named in the trace |
| Dispatcher success for this stage | not re-probed | no fixed-seed public-dispatcher probe was authorised |
| Published reference economics | committed-artifact | dated artifact, not proof of today's behaviour |

## Findings in this stage

No open finding is attributed to this stage by the re-audit; shared cross-stage findings are listed in `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- None re-opened as fixed for this specific stage; see `findings-and-fixes.md` for the entity-wide resolved list.
