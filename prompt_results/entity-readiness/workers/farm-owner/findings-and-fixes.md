# Farm owner findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were established in this
source-only pass. Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365.

Summary: **Critical 0 · High 0 · Medium 2 · Low 3** (unchanged by the enhancement pass; OWN-05 is
invalidated but retained below).

---

## OWN-01 (Medium) Owner is not a `WorkerState`; hours/fatigue split across two seams

- **Evidence class:** source-verified.
- **Exact source:** opening has no `W-owner` worker (`engine/scenario.ts:762-811`; only
  `extendedSystems.wellbeing` at `:797-804`). Owner pay branch at `engine/labor-system.ts:667-679`.
  Owner qualification reads wellbeing at `engine/scheduler/index.ts:285-301`. Daily-hour seam
  explicitly skips the owner at `engine/labor.ts:555-557`. `delegateWorkOrder` returns
  `UNKNOWN_WORKER` for the owner because it only searches `labour.workers`
  (`engine/delegation.ts:690-693`).
- **Re-verified:** `src/farmbench/engine/scenario.ts:762-811` (opening state has no `labour` and no owner
  worker), `src/farmbench/engine/labor-system.ts:348-408` (`advanceOwnerWellbeingTick` is the only
  writer of `wellbeing.workedHoursToday`), `src/farmbench/engine/labor.ts:549-580`
  (`recordOperatorHoursWorked` early-returns for `W-owner`, so the hired-hours seam is always 0 for the
  owner), `src/farmbench/engine/scheduler/index.ts:284-301`,
  `src/farmbench/engine/delegation.ts:690-693` (source-verified).
- **Why it matters:** the documented/premised model ("owner present in `WorkerState`, treated as a
  live resource by `workerAvailable`, `updateWorkerDay` accrues owner fatigue") is not what the code
  does. Owner hours live in `wellbeing.workedHoursToday` while hired hours live in
  `workerSeams[].hoursWorkedToday`; the two are never reconciled. The owner branch in
  `labor-system.ts` is unreachable under the canonical opening (the owner is never in
  `labour.workers`), and it reads `operatorHoursWorkedOnDay`, which is always 0 for the owner. An
  agent reasoning about the owner through worker predicates will be wrong.
- **Exact fix:** make one authority explicit. Either (a) document the owner as a non-worker whose
  sole availability authority is `extendedSystems.wellbeing`, delete the unreachable
  `W-owner` branch in `labor-system.ts`, and have `operatorQualifiedForOperation` consult
  `ownerHoursForState` (cap) in addition to fatigue; or (b) materialize the owner as a real
  `WorkerState` and route it through `workerAvailable`/`updateWorkerDay`. Either way, stop
  maintaining two hour ledgers.
- **Improved fix:** option (b) as written collides with the hierarchy invariant:
  `assertOrgHierarchy` throws `TypeError: duplicate owner worker id W-owner` whenever an employed
  `W-owner` exists in `labour.workers` (`src/farmbench/engine/delegation.ts:145-152`), while
  `orgChart` synthesizes the owner node separately (`:108-127`). A materialization fix must also
  relax that invariant and route owner pay through `settleWorkerPay` instead of the zeroing branch
  (`labor-system.ts:667-679`). Option (a) is the lower-risk fix; whichever is chosen, add a contract
  test that `wellbeing.workedHoursToday` and `workerSeams[W-owner].hoursWorkedToday` cannot disagree.
- **Regression scenarios:**
  - *Positive:* with owner wellbeing fatigue 95 (or projected owner hours > 12), binding an owner
    work order is rejected with a specific code; with fatigue 5 and 2 h used it succeeds.
  - *Negative:* a hired operator with identical hours is unaffected by the owner's wellbeing
    state, and the owner's blocked binding does not consume hired-worker hours.

## OWN-02 (Medium) Owner 12 h cap projects a flat 2 h per order, not real order hours

- **Evidence class:** source-verified.
- **Exact source:** `ownerHoursAfterBinding` adds `HOURS_PER_ORDER_PHASE_TICK * (ownerOrders + 1)`
  (`engine/scheduler/capacity.ts:543-555`, `HOURS_PER_ORDER_PHASE_TICK = 2` at `engine/labor.ts:481`),
  consumed by the activation gate at `tools/registry-work-order-activation.ts:297-306`.
- **Re-verified:** `src/farmbench/engine/scheduler/capacity.ts:543-555`,
  `src/farmbench/engine/labor.ts:481`,
  `src/farmbench/tools/registry-work-order-activation.ts:297-309` (the `OWNER_HOURS_EXCEEDED`
  return includes `maxHoursPerDay` and `overtimeMultiplier`) (source-verified).
- **Why it matters:** a high-acreage or long-duration owner order counts as only 2 h in the
  pre-bind projection, so the 12 h/day cap can be overshot within a day. The cap is real but the
  accounting is approximate.
- **Exact fix:** in `ownerHoursAfterBinding`, sum the actual booked/max hours of active owner
  orders (from work-order phase hours/acres) instead of a flat 2 h per order, or subtract the
  elapsed-hours seam from the order's remaining hours.
- **Regression scenarios:**
  - *Positive:* binding three 6 h owner orders is rejected once projected hours exceed 12.
  - *Negative:* binding three 2 h owner orders (6 h total) is accepted.

## OWN-03 (Low) Prompt-cited symbols are stale or module-private

- **Evidence class:** source-verified.
- **Exact source:** `ownerCapacityMultiplier` does not exist (current owner capacity multiplier is
  `fatigueCapacityMultiplier`, `engine/scheduler/capacity.ts:103-119`); `WorkerWorkOutcome` is
  actually `OwnerWorkOutcome` (`engine/labor.ts:600-604`); `rollInjury`
  (`labor-system.ts:211-276`), `rollWorkerIllness` (`:282-310`) and `runNightDomainPasses`
  (`:487-525`) are module-private (not exported).
- **Re-verified:** no match for `ownerCapacityMultiplier` under `src/farmbench`;
  `src/farmbench/engine/labor.ts:600-603` (`OwnerWorkOutcome`);
  `src/farmbench/engine/labor-system.ts:212`, `:283`, `:487` (all plain `function` declarations,
  no `export`) (source-verified).
- **Why it matters:** stale citations mislead an agent/tooling that resolves symbols by name; a
  private symbol cannot be imported or referenced externally.
- **Exact fix:** update the design text/prompt references to the current names, or export the Night
  helpers if they are intended public seams.
- **Regression scenarios:**
  - *Positive:* a symbol-resolution check finds every cited owner symbol in current source.
  - *Negative:* a renamed helper cited in docs fails the check and is reported, not silently
    passed.

## OWN-04 (Low) Owner overtime band is economically inert

- **Evidence class:** source-verified.
- **Exact source:** `OWNER_OPERATOR_BANDS.overtimeMultiplier` (`engine/labor.ts:475-478`) is read by
  `ownerHoursForState` (`capacity.ts:537-538`) but owner pay is forced to 0
  (`labor-system.ts:667-679`) and `ownerWorkOutcome` returns only `{hoursWorked, costCents: 0}`
  (`labor.ts:614-622`).
- **Re-verified:** `src/farmbench/engine/labor.ts:475-478`, `:614-622`;
  `src/farmbench/engine/scheduler/capacity.ts:536-538`;
  `src/farmbench/engine/labor-system.ts:147-152` (hired overtime premium), `:667-679`
  (owner pay zeroed) (source-verified).
- **Why it matters:** the overtime band is a readout only; it never affects cash, so "owner
  overtime" cannot be an economic signal for the owner. (The same multiplier is legitimately used
  for hired overtime in `dailyLaborCycle`, `labor-system.ts:148-152`.)
- **Exact fix:** either label the owner overtime field explicitly as informational, or add an
  opportunity-cost shadow price so overtime is visible in analysis without posting a wage.
- **Regression scenarios:**
  - *Positive:* owner overtime hours are reported as `>0` at 13 h used while cash and wages-payable
    are unchanged.
  - *Negative:* a hired operator at 13 h accrues overtime pay exactly once.

## [INVALIDATED] OWN-05 (Low) Off-farm owner income not located in the audited labour path

- **Invalidated:** a live off-farm income path exists outside the owner pay branch -
  `record_ancillary_income` (`src/farmbench/tools/registry/finance.ts:2383`) accepts wage-only
  `offFarmHours`/`wageCentsPerHour` (`:2392-2400`, `:2540-2553`) and is backed by
  `src/farmbench/engine/ancillary-income.ts` (`offFarmWageCents` `:97-104`, `ancillaryIncomeCents`
  `:54-68`, `SEASON_ANCILLARY_CAP_CENTS` `:33`); `src/farmbench/runner/scripted.ts:709` calls it.
  The original pass only traced the owner pay branch, so this was a verification gap, not a defect.
- **Evidence class:** historical (original) / source-verified (invalidation).
- **Exact source:** no off-farm-income posting found while tracing the owner pay branch
  (`engine/labor-system.ts:667-679`) and the finance settlement path.
- **Why it matters:** if off-farm income is documented as part of owner economics but has no live
  caller, the owner's cash position is understated (or the doc is stale). This pass could not
  confirm either way, so it is recorded as a verification gap rather than a defect.
- **Exact fix:** locate the off-farm income handler with `rg "off.?farm|offfarm|nonfarm income"` and
  either wire it to `postLedgerEntry` or remove the claim from the docs.
- **Regression scenarios:**
  - *Positive:* if implemented, an off-farm income event posts exactly one ledger credit to cash.
  - *Negative:* a second identical event on the same day does not double-post.

---

No Critical or High findings were established: the owner identity, span, unpriced labour, cert
exemption, cap at activation and capacity/fatigue readouts all hold in current source.

## New findings (enhancement pass)

None. The owner source area was re-read around every cited symbol and no additional material defect
was established beyond OWN-01..OWN-04.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| OWN-01 | Confirmed (source-verified) |
| OWN-02 | Confirmed (source-verified) |
| OWN-03 | Confirmed (source-verified) |
| OWN-04 | Confirmed (source-verified) |
| OWN-05 | Invalidated (off-farm income handler located at `finance.ts:2383`) |

Counts: confirmed 4 · corrected 0 · invalidated 1 · new 0. No severity changed. Runtime not
re-probed.
