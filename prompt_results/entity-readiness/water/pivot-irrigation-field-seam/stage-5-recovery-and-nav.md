# Stage 5 — Recovery and NAV

Date 2026-12-29. Evidence class for this stage: **source-verified** (no runtime probe).

## Scope

A failed pass is visible as an enabling-tool alert, persists through the tick and year
boundary, and pivot plus water-right NAV are counted once.

## Evidence matrix

| Item | Trace | Evidence |
|---|---|---|
| Public read surface | `get_observation` (notices + `waterService`), `get_field_status`, `get_water_status` | `registry/observability.ts:511`; observation alerts |
| Failure writer | `applyIrrigateCompletion` → `failIrrigationOrder(state, order, code)` | `water-rights.ts:1698-1720`, `:1778-1795` |
| Failure notice | `NO_WATER_RIGHT` / `WATER_RIGHT_EXPIRED` notice with `enablingTool: 'buy_water_right'` | `water-rights.ts:1768-1795` |
| Burst failure | `PIPE_BURST_ACTIVE` notice (message names `repair_burst_pipe`; **no `enablingTool` field**) | `water-rights.ts:1746-1758` (SEAM-16) |
| Gate rejection mapping | `WATER_REJECTION_SENTENCES` + `waterRejectionEnablingTool` for observation `nextRejectionCode` | `observe-alerts.ts:3741-3775`; `:4258-4335` |
| Persistence | `state.notices` is append-only in state; observation caps at `MAX_OBSERVED_NOTICES` keeping actionable notices first; `NoticeState.yearIndex` recorded | `observe-views.ts:7746-7798` |
| Order status | `failWorkOrder(candidate, reason)` sets `status: 'failed'` | `water-rights.ts:1713` |
| Retry path | new `irrigate_field` order (after `buy_water_right` / `repair_burst_pipe`) | `field-work.ts:448` |
| Water-right NAV | `waterRightCapitalCents`: `acres × 1,000 c` for each right whose `expiresYearIndex >= yearIndex` | `scoring.ts:373`, `:417-431`, `:917` |
| NAV once | `invariants-sensing-marketing-water.ts#assertWater` rejects duplicate right ids; `acquireWaterRight` filters the replaced id; one right per field id by construction | `invariants...:366-380`; `water-rights.ts:340-360` |
| Pivot NAV | none (no pivot term in `scoreFarmRun`) | `scoring.ts` (SEAM-03) |
| Unpurchased right | lazily created `defaultRight` has `acres = field.acres`, no expiry → adds `acres × 1,000 c` NAV after a first order | `water-rights.ts:246-260`; `field-work-irrigation-gates.ts:128-136` (SEAM-01) |
| Failed-pass recovery helper | `applyReplantFieldCompletion` / `replantFieldWorkOrderAlias` — no live caller in `src/` | `water-operations.ts:890`, `:907` (SEAM-07) |
| Exact symbols | `water-rights.ts#failIrrigationOrder`, `#applyIrrigateCompletion`; `observe-alerts.ts#WATER_REJECTION_SENTENCES`, `#waterRejectionEnablingTool`; `scoring.ts#waterRightCapitalCents` | — |

## Trace

1. **Failed pass is visible.** A settlement failure creates a `NoticeState` and calls
   `failIrrigationOrder`, which sets the work order to `failed` with the code as the failure
   reason. The notice is returned by `get_observation.notices` with its `yearIndex`, phase and
   enabling tool. The two entitlement failures (`NO_WATER_RIGHT`, `WATER_RIGHT_EXPIRED`) carry
   `enablingTool: 'buy_water_right'`.
2. **Enabling tool — partial.** `PIPE_BURST_ACTIVE`, `IRRIGATION_CAPACITY_CLAMPED`,
   `IRRIGATION_OVERAPPLICATION` and `PIVOT_UNIFORMITY` notices have no `enablingTool` field and
   no `NOTICE_TOOL_BY_CODE` entry, so the observation leaves them non-actionable (SEAM-16).
   The field's `waterService.enablingTool` still resolves the rejection code through
   `waterRejectionEnablingTool`, so recovery is discoverable from the field report.
3. **Persists through tick and year boundary.** `state.notices` is a persisted array and is not
   pruned at the year boundary; the observation view merges state notices with cold-exposure
   notices and slices to `MAX_OBSERVED_NOTICES` with actionable notices first. An old notice
   can therefore be dropped from the view under pressure, but the state record persists.
4. **Retry / recovery.** `failWorkOrder` moves the order to `failed` (no automatic retry). The
   agent can re-issue `irrigate_field` after `buy_water_right`/`repair_burst_pipe`. The
   promised SF-01 failed-pass helper (`applyReplantFieldCompletion`) is only reached from
   `replantFieldWorkOrderAlias`, which has no live caller (SEAM-07).
5. **NAV once.** `waterRightCapitalCents` walks `state.water.rights` once; each right is
   counted once (`rightIds` uniqueness is asserted in the invariant gate). The same bucket is
   then used by both the holding and forced-liquidation books (`apply`/`waterRights` weight
   0.7 at line 1179). A pivot contributes nothing (SEAM-03).
6. **NAV cheaply inflated.** Because the feasibility gate commits `ensureFieldWater`'s lazy
   `defaultRight` (`acres = field.acres`, no `expiresYearIndex`), the first irrigation order on a
   pivot/home-yard parcel adds `field.acres × 1,000 c` to NAV without any purchase (SEAM-01).
   A 120-acre pivot parcel gains 120,000 c.
7. **Durability.** The right and its `usedMl` are persisted across phases and year rollover;
   `normalizeWater` resets `usedMl` when `yearIndex` changes (only when next invoked through
   `ensureFieldWater`). No invariant rejects an unpurchased right.

## Gate verdict

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Partial — failed-pass notices exist; SF-01 recovery helper unwired |
| Effective | Partial — balanced/observable, but NAV inflation via lazy default right |
| Observable | Partial — water notices work; burst/clamp lack `enablingTool` |
| Settled & durable | Partial — NAV counted once, pivot has no NAV |
| Repeatable & economical | Partial |

**Stage verdict: partially functional** (SEAM-01, SEAM-03, SEAM-07, SEAM-16).

