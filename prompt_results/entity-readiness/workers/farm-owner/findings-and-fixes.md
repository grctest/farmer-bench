# Farm owner (W-owner) — findings and fixes (re-verified 2026-11-28)

Scope: only the owner stakeholder. Claims re-derived from **current source** at HEAD `b170effb`; evidence is `source-verified` unless stated. No dispatcher probe was run. All six prior findings still reproduce.

## OWN-02 — Medium — OPEN — terminal outcome not observable in `get_owner_status`

**Current source:** `ownerWorkOutcome` yields `retired`/`deceased` (`labor.ts:573-586`) and `operatorQualifiedForOperation` fails closed on them (`scheduler/index.ts:280-289`). But `ownerStatusPayload` (`wellbeing-system.ts:434-492`) takes only `{wellbeing, ownerInjury}` and calls `isOwnerUnavailable(injury)` without a lifecycle; `get_owner_status` (`tools/registry/observe.ts:1584-1597`) passes exactly those two fields. `buildObservation` *does* publish lifecycle status, `laborFactor` and `coverageHint` (`observe.ts:3084-3104`), so the gap is specific to the dedicated status tool.
**Fix:** add an `ownerLifecycle` input to `ownerStatusPayload`, pass `state.extendedSystems?.ownerLifecycle` from `get_owner_status`, and publish `status`, `terminal: true`, plus recovery-vs-terminal distinction.
**Positive regression:** a retired owner is reported terminal by `get_owner_status` and cannot be booked.
**Negative regression:** an ill owner reports `recovering` with `recoveryDaysRemaining`, not terminal.

## OWN-03 — Medium — OPEN — off-farm income has no cited ledger posting

**Current source:** `ownerOffFarmIncomeCents` (`household-system.ts:40-49`) zeroes income when the owner is unavailable. `applyHouseholdNight` (`labor-system.ts:571-638`) computes it from `householdSeam`, reduces `shortfallPerDay`, and posts a household draw expense (`:580-598`) and disability sick pay (`:505` area), but no `postLedgerEntry` cash credit for the off-farm income itself exists in that path.
**Fix:** post one cash credit (debit `ancillary_income`, credit `cash`) when income > 0 and the owner is available, keyed by day to avoid double posting; or document it explicitly as non-cash and exclude it from NAV claims.
**Positive regression:** an available owner's off-farm income posts exactly once and raises cash/NAV.
**Negative regression:** an injured owner's income is 0, no line posts, and no double posting across nights.

## OWN-05 — Low — OPEN — dual hour accounting

**Current source:** owner hours are derived from `extendedSystems.wellbeing.workedHoursToday` (`observe.ts`, `scheduler/capacity.ts:382-384`), while hired hours accumulate in `workerSeams.hoursWorkedToday` via `recordOperatorHoursWorked`, which skips `W-owner` (`labor.ts:503-511`). Both stores are legitimate but differ.
**Fix:** document the dual accounting in `lat.md/machinery-labor.md` and the observation payload, or unify owner hours into `workerSeams` with a wellbeing mirror.
**Positive regression:** observed owner hours match the capacity number used by the scheduler.
**Negative regression:** a hired hand's hours never appear in the owner readout.

## OWN-01 — Low — OPEN — stale symbol name in prompt

**Current source:** no `OWNER_WORK_OUTCOME` symbol exists; actual names are `OwnerWorkOutcome` (`labor.ts:554`) and `ownerWorkOutcome` (`:573`).
**Fix:** correct the prompt/docs to the actual names.
**Positive regression:** symbol lookup resolves to `labor.ts:554/573`.
**Negative regression:** no dangling `OWNER_WORK_OUTCOME` reference remains.

## OWN-04 — Low — OPEN — provisional owner_operator band

**Current source:** `OWNER_OPERATOR_BANDS` (`labor.ts:437-440`) reads 12 h / 1.5× from `catalog/data/labour/labour.json`, whose `provenance` is `{source:'estimate', confidence:'low'}`.
**Fix:** calibrate the band or flag it as provisional in agent-facing docs.
**Positive regression:** a 12 h owner day at 1.5× posts the catalog-derived premium.
**Negative regression:** a 13 h request is rejected by `withinOperatorDailyShiftCap` (`labor.ts:485-496`) rather than silently paid.

## OWN-06 — Low — OPEN — private Night helper cited as public symbol

**Current source:** `runNightDomainPasses` is module-private at `labor-system.ts:678` (called `:767,1261`) and `rollInjury` is private at `:184`; the prompt cites both as public symbols to verify.
**Fix:** cite the public `createLaborSystem` (`labor-system.ts:719`) entry point, or export the helpers deliberately.
**Positive regression:** a symbol lookup for the Night pass resolves to a public caller.
**Negative regression:** no documented public symbol is actually module-private.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| OWN-02 | Medium | OPEN — terminal status missing from `get_owner_status` |
| OWN-03 | Medium | OPEN — off-farm income not posted to ledger |
| OWN-05 | Low | OPEN — dual hour accounting |
| OWN-01 | Low | OPEN — stale prompt symbol |
| OWN-04 | Low | OPEN — provisional band |
| OWN-06 | Low | OPEN — private helper citation drift |

## Previously reported / now resolved

| Prior item | Resolution | Evidence |
|---|---|---|
| Owner work-gating did not distinguish terminal lifecycle states from recoverable illness | **Resolved (still fixed):** `isOwnerUnavailable` delegates to `isOwnerAvailableForWork`, which returns false for `retired`/`deceased` and for `ill` with days remaining | `owner-health.ts:21-35`, `wellbeing-system.ts:420-425` — source-verified; earlier fix commit is dated evidence only |

No other prior finding was resolved by this re-run; all six listed above still reproduce.
