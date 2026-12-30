# 11. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for a ditch: registration, inspection and
repair costs against the field access, storage protection, housing, power or
theft loss it prevents. Repeat a second year to prove condition, due day and
failure history persist and `assertStateInvariants` holds. Report technical
support and economic viability separately.

## Fixture (declared, not executed)

- Seed `ditch-audit-2026`; default ruleset; standard opening
  (`buildStartingState(catalog)`); horizon 365 days (yearIndex 0, day 1–365).
- Audit asset: `ditch` id `ditch-audit`, field scope `F-001`, registered on
  day 1 at `conditionPct: 100` by `register_infrastructure_asset`.
- **No runtime probe was authorized or executed.** The economics below are
  source-derived arithmetic and explicitly not a measured outcome.

## Verdict

- **Technical support: partial.** Persistence, year-boundary overdue arithmetic
  and invariants are designed and wired; the recovery path is broken for the
  construct route (DITCH-01/02) and condition never decays (DITCH-03).
- **Economic viability: negative (source-derived, not measured).** A healthy
  ditch changes no service factor; costs are 100,000c to register and 15,000c to
  repair; inspection is free; disposal is free.

## Source-derived 365-day cash/NAV ledger for one ditch

| Line | Cents | Notes |
|---|---|---|
| Registration capital | −100,000 cash / +100,000 structures | cash→asset, total NAV unchanged |
| Inspection (×2–4 per year if due) | 0 | no cost, no gain to a 100% asset (risk 0 at due day) |
| Failure penalty (if missed/stormed) | −15 condition; NAV −20,000 (condition) −15,000 (repair step) | see stage 09 |
| Direct repair | −15,000 cash / +30,000 NAV | restores condition to 100 |
| Construct repair | 0 cash repair; work-order fuel/operator cost; +10 condition per completed order (claim needed) | DITCH-02 |
| Healthy service value | 0 | `infrastructureKindFactor` is 1 with or without the asset |
| Blocked-field cost if failed | all work orders on `F-001` pause | not quantifiable without a run |
| Disposal | 0 cash; NAV − current basis; stale field derate retained (DITCH-09) | |

**Economic conclusion:** the ditch has no positive service channel
([DITCH-05](findings-and-fixes.md)). Its only deltas are self-inflicted
risk and repair cost. On a fixed seed the economically rational policy is: do
not register a ditch; if one is present and failed, repair at 15,000c only if a
work-in-progress order is blocked, otherwise dispose (free) — subject to the
stale-derate defect. No generic reference profitability or single seed can
overcome the absence of a positive service; the entity is not economically
viable as currently specified.

## Repeatability (source-derived, second year)

| Requirement | Current behaviour | Evidence class |
|---|---|---|
| Condition persists | condition is a stored field; survives tick/year; not decayed — which also means it persists unchanged | source-verified |
| Due day persists | `dueDay` fixed at 90 in state; `infrastructureOverdueDays` computes `(year − lastInspectedYear)*365 + day − 90` | source-verified |
| Failure history persists | `failed`, `failedYearIndex`, `failedDay`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `lastFailureNoticeYearIndex` are persisted; stamp cleared on repair | source-verified |
| Notice suppression resets per year | `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` are compared to the current `yearIndex` | source-verified |
| Year-2 re-notification | a still-uninspected year-1 asset gets a new due notice in year 2; failure notices repeat once per year | source-verified |
| Invariants across boundary | `assertInfrastructureState` is in `STATE_INVARIANT_DOMAINS` and `runTick` validates (Night close by default) | source-verified |
| `daysUntilDue` after boundary | `get_infrastructure_status` is not year-aware — DITCH-07 | source-verified |
| Second-year same-day inspection RNG | repeats the year-1 draw because the key has no year — DITCH-13 | source-verified |
| Construct repair after year boundary | `constructYearIndex` allows one gain per year; a new year permits another | source-verified |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Persistence | `FarmState.extendedSystems.infrastructure`, canonical JSON; `assertInfrastructureState` bounds; no snapshot writer strips it | source-verified |
| Tick/year boundary | `runTick` (`engine/tick.ts`) advances the clock and runs `assertStateInvariants`; `advanceInfrastructureNight` uses the completed Night clock | source-verified |
| Overdue arithmetic | `infrastructureOverdueDays`/`infrastructureDaysUntilDue` (year-aware) | source-verified |
| Invariants | `assertInfrastructureState` in `invariants.ts` (226) | source-verified |
| Economics | register cash/NAV, repair cash/NAV, drainage derate, tile NAV, storm/flood | source-verified |

## Technical support vs economic viability

- **Technical support:** the entity exists, is observable, fails, blocks,
  damages, and settles NAV. Repeatability of the tax state and the failure
  history is present. The loop is not complete because the construct repair
  path is dead and condition has no decay.
- **Economic viability:** **no positive case exists** in the current rules.
  Report separately from the technical verdict.

## Evidence class

`source-verified` for all design facts; **no** `runtime-probed` claim; the
fixed-seed fixture is declared for a future authorized probe.

