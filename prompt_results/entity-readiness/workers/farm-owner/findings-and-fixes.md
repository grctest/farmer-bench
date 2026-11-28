# Farm owner (W-owner) — findings and fixes (re-verified 2026-11-28)

Scope: only the owner stakeholder. Claims re-derived from current source at HEAD `b22a8a34`; evidence **source-verified** unless stated. No dispatcher probe was run. Severity follows the prompt rubric.

## OWN-02 — Medium — OPEN — terminal outcome not observable in get_owner_status

**Current source:** `ownerWorkOutcome` yields `retired`/`deceased` (`labor.ts:425-439`) and `operatorQualifiedForOperation` fails closed on them (`scheduler/index.ts:271-278`). But `get_owner_status` (`tools/registry/observe.ts:1531-1542`) calls `ownerStatusPayload` with only wellbeing/ownerInjury (`wellbeing-system.ts:434-450`), which has no lifecycle input. `buildObservation` **does** publish lifecycle status/`/laborFactor`/`coverageHint` (`observe.ts:2714-2739`), so the gap is specific to the dedicated status tool.
**Fix:** add an `ownerLifecycle` input to `ownerStatusPayload` and pass `state.extendedSystems?.ownerLifecycle` from the `get_owner_status` handler; publish `status`, `terminal: true` and recovery vs terminal distinction.
**Positive regression:** a retired owner is reported terminal by `get_owner_status` and cannot be booked.
**Negative regression:** an ill owner is reported `recovering` with `recoveryDaysRemaining`, not terminal.

## OWN-03 — Medium — OPEN — off-farm income has no cited ledger posting

**Current source:** `ownerOffFarmIncomeCents` (`household-system.ts:40-49`) zeroes income when unavailable. `applyHouseholdNight` (`labor-system.ts:571-640`) computes it from `householdSeam` and reduces `shortfallPerDay`, and posts a *household draw* expense (`:581-589`) and disability sick pay (`:505`), but no `postLedgerEntry` cash-credit line for the off-farm income itself was found in that path.
**Fix:** post one `postLedgerEntry` credit to cash (debit `ancillary_income`/appropriate account) in the Night household pass when income >0 and owner available, keyed by day to avoid double posting; or document explicitly as non-cash and exclude it from NAV claims.
**Positive regression:** an available owner's off-farm income posts exactly once and raises cash/NAV.
**Negative regression:** an injured owner's income is 0, no line posts, and no double posting across nights.

## OWN-05 — Low — OPEN — dual hour accounting

**Current source:** owner hours come from `extendedSystems.wellbeing.workedHoursToday` (`observe.ts:2728`, `capacity.ts:370-389`), while hired hours accumulate in `workerSeams.hoursWorkedToday` via `recordOperatorHoursWorked` (`labor.ts:307-386`), which explicitly skips `W-owner` (`:361`). Both are legitimate but use different stores.
**Fix:** document the dual accounting in `lat.md/machinery-labor.md` and the observation payload, or unify owner hours into `workerSeams` with a wellbeing mirror.
**Positive regression:** owner hours published in observation match the wellbeing-derived capacity number used by the scheduler.
**Negative regression:** a hired hand's `hoursWorkedToday` never appears in the owner's readout.

## OWN-01 — Low — OPEN — stale symbol name in prompt

**Current source:** there is no `OWNER_WORK_OUTCOME` symbol. The actual names are `OwnerWorkOutcome` (interface, `labor.ts:406-411`) and `ownerWorkOutcome` (function, `:425-439`).
**Fix:** correct the prompt/docs to the actual symbol names.
**Positive regression:** symbol lookup resolves to `labor.ts:406/425`.
**Negative regression:** no dangling `OWNER_WORK_OUTCOME` reference remains.

## OWN-04 — Low — OPEN — provisional owner_operator band

**Current source:** `OWNER_OPERATOR_BANDS` (`labor.ts:289-292`) reads `max_hours_per_day: 12` and `overtime_multiplier: 1.5` from `catalog/data/labour/labour.json`, whose `provenance` is `{source: 'estimate', confidence: 'low'}`.
**Fix:** calibrate the band or flag it as provisional in agent-facing docs.
**Positive regression:** a 12 h owner day at 1.5x posts the catalog-derived premium.
**Negative regression:** a 13 h request is rejected (`withinOperatorDailyShiftCap`, `labor.ts:337-348`) rather than silently paid.

## OWN-06 — Low — OPEN — private Night helper cited as public symbol

**Current source:** `runNightDomainPasses` is module-private at `labor-system.ts:678` (called at `:767,1256`) and `rollInjury` is private at `:184`; the prompt cites both as public symbols to verify.
**Fix:** update citations to name the public `createLaborSystem` (`labor-system.ts:719`) entry point, or export the helpers deliberately.
**Positive regression:** a symbol lookup for the Night pass resolves to a public caller.
**Negative regression:** no documented public symbol is actually module-private.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| OWN-02 | Medium | OPEN — terminal status missing from get_owner_status |
| OWN-03 | Medium | OPEN — off-farm income not posted to ledger |
| OWN-05 | Low | OPEN — dual hour accounting |
| OWN-01 | Low | OPEN — stale prompt symbol |
| OWN-04 | Low | OPEN — provisional band |
| OWN-06 | Low | OPEN — private helper citation drift |

## Previously reported / now resolved

| Prior item | Resolution | Evidence |
|---|---|---|
| Owner work-gating did not distinguish terminal lifecycle states from recoverable illness | **Resolved at the work gate**: `isOwnerUnavailable` delegates to `isOwnerAvailableForWork`, which returns false for `retired`/`deceased` and for `ill` with days remaining | `owner-health.ts:21-35`, `wellbeing-system.ts:420-425`, commit `d65e9624` (2026-11-28) — source-verified + committed-artifact. Observability gap OWN-02 remains. |
