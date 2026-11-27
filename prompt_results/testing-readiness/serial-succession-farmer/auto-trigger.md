# Auto-trigger bound

**Verdict: GUARDED (one-shot window, exact-match caveat).** The auto-file path can fire at most once because it shares the one-shot plan guard, but it requires an exact `waitingDays === 30`.

## Design intent

[[lat.md/community-welfare.md#Succession]]: `advanceSuccessionNight` "auto-files only when an unavailable injury has waited exactly `SUCCESSION_AUTO_TRIGGER_NIGHTS` 30 nights and cash covers `DEFAULT_ESTATE_COST_CENTS` 250,000 cents, naming `family-successor`." [[lat.md/finance-night.md#Lifecycle and household]] places succession among the lifecycle seams; the actual call is in the automation Night pass.

## Source trace (source-verified)

- `src/farmbench/engine/succession.ts:26` `SUCCESSION_AUTO_TRIGGER_NIGHTS = 30`; `:29` `DEFAULT_ESTATE_COST_CENTS = 250_000`.
- `src/farmbench/engine/succession.ts:120-144` `advanceSuccessionNight(state, _clock)`: returns unchanged if any plan seam exists (`:124-129`); requires `ownerInjury.unavailable`, `waitingDays === 30`, and cash ≥ 250,000 (`:130-138`); then calls `planSuccession` with `successorId:'family-successor'`, `planKind:'illness'`, `estateCostCents: DEFAULT_ESTATE_COST_CENTS` (`:139-143`).
- `src/farmbench/engine/automation.ts:31` imports `advanceSuccessionNight`; `:374` `runNightAutomations` calls it at `:382` after `advanceInfrastructureNight`, before drainage/waste/annual maintenance. So the auto-file is a **Night automation** pass, not a finance-lifecycle wrapper.
- `src/farmbench/engine/labor-system.ts:494-496` increments `waitingDays` by one per unavailable night when `wasUnavailable` was true; `:485-490` recovery clears the details.
- `src/farmbench/engine/state/invariants-extra.ts:678-679` requires `waitingDays` to be a non-negative safe integer.

## Observed state changes / rejection codes (source-derived)

- The "trigger repeatedly" attempt is bounded: after the first auto-file, `extendedSystems.successionPlan` exists and every subsequent `advanceSuccessionNight` returns the state unchanged.
- The "nonexistent cash" attempt is bounded by `state.finance.cashCents < 250_000` (`:135`) — no plan and no standing.
- Exact-match risk: if the injury is unavailable for 31 nights without the Night pass observing the 30th (e.g. a phase/clock anomaly or a state restored with `waitingDays > 30`), the condition never matches again because the counter continues increasing. `needs runtime confirmation` whether any shipped path can skip the exact value; source shows only `+1` increments from `labor-system.ts:495`.

## Assessment

The one-shot bound holds and the auto-file uses the published estate cost rather than a caller value. Medium observation: the exact-equality gate is brittle compared with `>=`; prefer `waitingDays >= SUCCESSION_AUTO_TRIGGER_NIGHTS` plus a persisted `autoFiled` marker.
