# Findings and fixes — cow farmer

Ranked Critical / High / Medium / Low. Every finding names an exact file/symbol fix
and a positive + negative regression scenario. Status reflects the current tree
(`source-verified`, 2026-12-28). Prior finding ids (COW-01..06) are carried forward
from the earlier audit wave and re-checked against source.

## COW-01 — High — open

**No fixed-seed cattle-only 365-day margin; only committed 365-day reference is a mixed crop+layer script that is unprofitable on seeds 1-3.**

- Evidence (`source-verified`): the only dairy driver is `dairy_day_loop` in
  `src/farmbench/runner/lifecycle-drivers.ts:130`, which submits a single
  `manage_livestock action=inspect` per phase through `runPhaseLoop`. The only dairy
  scenario is `dairy-week` (7 days) at
  `src/farmbench/runner/scenario-library.ts:111` (`driverId: 'dairy_day_loop'`).
  There is no `cattle_year_loop`, no super-seed beef driver, and no 365-day
  dairy/beef scenario or budget.
- Evidence (`committed-artifact`): `docs/reference/scripted-year-baseline.json`
  records profit `-23,045,970` / `-27,508,202` / `-16,597,981` cents on seeds
  `1,2,3`, all `profitable: false`, for `driver: "scripted_farm_year"` — a mixed
  crop + layer script, not a cow-only enterprise.
- Why it matters: the prompt's section 8 ("Profit") cannot be answered for this
  persona; economic viability is unestablished and source arithmetic alone cannot
  prove a 365-day payback.
- **Fix (engine/runner):** add a cattle-only lifecycle driver and scenario, e.g.
  `cattle_year_loop` in `LIFECYCLE_DRIVERS` (`src/farmbench/runner/lifecycle-drivers.ts`)
  that drives a dairy or beef herd through a 365-day operational loop (buy → feed →
  breed → calve → collect → manure → sale) through the public dispatcher, plus a
  matching `DRIVER_BANDS` entry, and a `cattle-year` scenario in
  `src/farmbench/runner/scenario-library.ts#SCENARIOS`.
- **Positive regression:** a fixed-seed 365-day `cattle_year_loop` run completes with
  `outcome: completed`, a non-zero herd ledger and deterministic terminal hash.
- **Negative regression:** a run with a herd but no `milking_parlor`/serviced robot
  must produce `PREREQUISITE` (`enablingTool: buy_machine`) at collect; the band
  must fail closed if `dairy_day_loop` reverts to inspect-only.

## COW-04 — High — half open (disclosure landed, enforcement not)

**Synthetic NMP nitrogen threshold has no enforcement; `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT = 'disabled'`.**

- Evidence (`source-verified`): `src/farmbench/engine/manure-management.ts:79`
  publishes `export const SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT = 'disabled' as const;`
  and `syntheticNmpThresholdEnforcementStatus()` returns it; `manureManagementStatus`
  exposes `syntheticNThresholdEnforcement: 'disabled'`.
- Status: the disclosure half is implemented; the enforcement half is still absent:
  no handler rejects an NMP filing or nitrogen rate against a threshold.
- **Fix (engine):** either keep it explicitly launched-off with a documented
  "non-enforcing" statement, or implement a real threshold check in
  `manureManagementStatus` / the NMP filing handler under
  `src/farmbench/tools/registry/compliance.ts` so `syntheticNThresholdEnforcement`
  can become `'enforced'` when a state-derived `limitLbN` is exceeded.
- **Positive regression:** with a NMP over-threshold filing the compliance handler
  returns a non-OK code with the threshold and `enablingTool`; a below-threshold
  filing succeeds. **Negative regression:** a disclosure-only change must keep the
  status field honest (`'disabled'`) and must not add an unsatisfiable rejection.

## COW-07 — Medium — open

**The dry-off alert fires for every day the cow is dry and names an enabling tool that then refuses.**

- Evidence (`source-verified`): `src/farmbench/engine/observe-alerts.ts:2177-2187`
  pushes the `dairy:<id>:dry_off` alert whenever
  `herd.lactationDay !== undefined && dairyDryOffDue(herd.lactationDay)`.
  `dairyDryOffDue` is `dayInMilk >= 245` (`src/farmbench/engine/calibrated-livestock.ts:451`).
  The Night tick already stops milking at that boundary
  (`src/farmbench/engine/livestock-tick.ts:1074`), so the alert stays true for the
  ~60-day dry period until the next calving resets `lactationDay`. The
  `manage_livestock action=dry_off` handler rejects in the same window because
  `shouldDryOff(daysInMilk)` is true
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:134`), returning
  `VALIDATION_ERROR reason: 'cow is already dry'`.
- **Fix:** in `observe-alerts.ts` (dry-off block), only emit the alert on the
  transition or while `lactationDay < 305`; drop it once the cow is dry, or point to
  the calving path.
- **Positive regression:** a herd at 245 days emits a single transition `DRY_OFF`
  notice; a herd at 260 days does not repeatedly advertise a rejecting
  `manage_livestock` action. **Negative regression:** a herd at 205 days still gets
  the dry-off advisory and `dry_off` succeeds.

## COW-08 — Medium — open

**The tick dry-off boundary and the `dry_off` action boundary disagree, leaving the action unavailable for the entire 245-305 window.**

- Evidence (`source-verified`): `dryOffLivestock`
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:128-150`) gates on
  `shouldDryOff(daysInMilk)` (now `daysInMilk >= 245` after the default was changed
  to `CALIBRATED_DAIRY.dryPeriodDays`) and on success sets `lactationDay: 305`.
  The Night tick stops milk at `dairyDryOffDue(lactationDay)` (245) but does not
  set `lactationDay: 305`, so from 245 to 305 the manual `dry_off` action rejects
  and its success branch is only reachable at 200-244.
- **Fix:** align on one helper (`dairyDryOffDue`); have the action succeed
  (idempotently) when the cow is already dry-eligible instead of returning
  `VALIDATION_ERROR`, or have the tick stamp `lactationDay = 305` at dry-off.
- **Positive regression:** `dry_off` at day 250 returns `OK` (idempotent); the
  tick's `newlyDry` notice and the action's state agree. **Negative regression:** a
  cow at day 100 is still refused with the un-economical boundary.

## COW-02 — resolved (previous High)

Dairy-status discovery is exposed: `manage_dairy` advertises
`action=get_dairy_status` (`src/farmbench/tools/registry/animal-care.ts:1970`), and
the guidance block in `src/farmbench/tools/livestock/livestock.ts` lists
`manage_dairy action=get_dairy_status` as a canonical read alongside
`get_herd_status`.

## COW-03 — resolved (previous High)

`src/farmbench/engine/observe.ts:5337` now defines `manureReadinessObservation`,
which merges MMP, storage, windrow and application records and names enabling tools
(`get_mmp_status`, `manage_manure`, `get_manure_applications` via
`validateRegisteredToolReference`); it is called from `buildObservation` and
published as `manureReadiness`.

## COW-05 — resolved (previous Medium)

Milk settlement base is no longer the stale 42c/lb catalog quote: the catalog row
`src/farmbench/catalog/data/products/livestock.json` (`id: "milk"`) is now
`base_price.amount_cents: 19, unit: "lb"`, matching the Class III midpoint
(`CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` 1750-1950 rounded to 19c/lb) and
`MILK_CLASS_III_BASE_CENTS_PER_CWT` (`src/farmbench/engine/dairy-operations.ts`).
`milkSettlementMultiplier` / `milkComponentPricing` apply component/SCC
multipliers on that base, and `milkPayableCeiling` caps the processor outlet at
1.25.

## COW-06 — resolved (previous Medium)

The dry-off alert now uses `dairyDryOffDue(herd.lactationDay)`
(`src/farmbench/engine/observe-alerts.ts:2181`) at day 245 rather than 305, and
`shouldDryOff`'s default is `CALIBRATED_DAIRY.dryPeriodDays` (60).
The previous "fires at day 305" mismatch is gone. (Residual friction is captured
under COW-07/08.)

## Low notes (no separate finding)

- `manureReadinessObservation` is not exported from `observe.ts` (internal helper);
  the prompt names it as a path anchor, not a public symbol, so this is expected.


## Implementation status (2026-12-30)

All four open findings were implemented at the root cause and verified with narrow
commands. COW-02/03/05/06 were re-checked against current source and remain resolved.

### COW-01 — High — Implemented and verified (short fixed-seed probe)

- **Added** a cattle-only lifecycle driver `cattle_year_loop` in
  `src/farmbench/runner/lifecycle-drivers.ts` (`LifecycleDriverId`,
  `LIFECYCLE_DRIVERS`, `DRIVER_BANDS` band 0.3–2.0, `runLifecycleDriver` dispatch,
  `cattleYearPrelude`, `cattleYearDaily`) that buys a dairy herd and used parlor,
  orders TMR feed, feeds, breeds, collects and sells milk, handles manure, beds,
  repairs the parlor, issues the movement certificate, dries off in the 200–244
  window, handles colostrum, and runs through the public dispatcher.
- **Added** the `cattle-year` scenario (365 days, seed `scenario-cattle`,
  `driverId: 'cattle_year_loop'`) in
  `src/farmbench/runner/scenario-library.ts`.
- **Tests** (`tests/unit/runner/cattle-year-driver.test.ts`): driver/band/scenario
  registration; 12-day dispatcher trace exercising buy/feed/breed/collect/manure/sale;
  deterministic fixed-seed hash; no-parlor collect refusal
  `PREREQUISITE { enablingTool: 'buy_machine' }`; fixed-seed 365-day run entry.
- **Probe evidence**: `bun /tmp/probe-driver.ts 25` (fixed seed `scenario-cattle`,
  `cattle_year_loop`) → `outcome: completed`, `ticks: 100`, `navCents: 18,471,915`
  (0.833× opening NAV), `finalHash: ebd5e4a306fa61d279eeca3b6e0c234f05a8e9c83f34d6cab8539049f8056069`.
- **Intentional behavior change**: the cattle-only margin is now measurable through a
  named fixed-seed driver and scenario; the band fails closed for ratios outside
  0.3–2.0.

### COW-04 — High — Implemented and verified

- **Enforcement**: `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` and
  `MMP_CALIBRATED_FRAMEWORK.syntheticNThresholdEnforcement` are now `'enforced'`
  (`src/farmbench/engine/manure-management.ts`).
- **State-derived limit**: new `SYNTHETIC_NMP_NITROGEN_TOLERANCE_FACTOR` (1.25) and
  `syntheticNmpNitrogenThreshold` derive a per-field `limitLbN` from the field's
  state-carried crop (`cropStand`/`fieldHistory`) and the catalog
  `nitrogen_reference_lb_ac`.
- **Filing gate**: `fileNutrientManagementPlan` in
  `src/farmbench/tools/registry/compliance.ts` refuses a planned rate above the
  limit with `VALIDATION_ERROR`, the field/limit, and `enablingTool:
  'get_nitrogen_guidance'`; the filing and `get_nmp_status` report
  `thresholdEnforcement: 'enforced'`.
- **Reachability fix found during implementation**: the generated `file_report`
  schema did not admit the `answers` argument, making the NMP filing handler
  unreachable through the public surface. Added `answers` to `file_report` in
  `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME`).
- **State/invariant update**: `NutrientManagementPlanFiling.thresholdEnforcement`
  accepts `'enforced'` (`src/farmbench/engine/state/manure-state.ts` and
  `src/farmbench/engine/state/invariants.ts`).
- **Tests**: `tests/unit/runner/nmp-compliance.test.ts` 9 pass (incl. new
  over-threshold rejection and within-threshold acceptance); stale
  `INSUFFICIENT_FUNDS` expectation corrected to canonical `INSUFFICIENT_CASH`;
  `tests/unit/engine/calibrated-manure.test.ts` 8 pass;
  `tests/unit/engine/enh-slice-04b.test.ts` (manure status filter) 2 pass.
- **Intentional behavior change**: over-threshold NMP filings are rejected; the
  disclosure field reports `enforced`.

### COW-07 — Medium — Implemented and verified

- `src/farmbench/engine/observe-alerts.ts` now emits `dairy:<id>:dry_off` only in
  the eligible `200..244` days-in-milk window (uses new
  `DAIRY_DRY_OFF_MIN_ECONOMICAL_DAY` from `src/farmbench/engine/dairy-operations.ts`,
  also consumed by `dryOffEconomics`). Once the cow is dry at `dairyDryOffDue`, the
  alert no longer advertises a rejecting `manage_livestock` call.
- **Test**: `tests/unit/engine/herd-value-and-cap-fixes.test.ts -t dry-off` pass
  (alert at 205 true; 245 and 260 false).
- **Intentional behavior change**: a 205-day cow still gets the dry-off advisory;
  dry cows stop receiving the alert.

### COW-08 — Medium — Implemented and verified

- `dryOffLivestock` in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
  now gates on the single `dairyDryOffDue` helper and returns `OK` with
  `alreadyDry: true` when the cow is already at/after the dry boundary, so the
  245–305 window is reachable without rewinding `lactationDay`.
- **Tests**: `tests/unit/engine/livestock-dairy-depth.test.ts` 18 pass, including
  idempotent dry-off at 245 and 260 (lactationDay preserved) and `VALIDATION_ERROR`
  for an uneconomic day-100 dry-off.
- **Intentional behavior change**: manual dry-off is idempotent in the dry window.

### Re-verified resolved findings

- **COW-02** still resolved: `manage_dairy action=get_dairy_status` advertised and
  reachable; guidance lists it in `src/farmbench/tools/livestock/livestock.ts`.
- **COW-03** still resolved: `manureReadinessObservation` in
  `src/farmbench/engine/observe.ts` feeds `buildObservation` with enabling tools.
- **COW-05** still resolved: `milk` catalog base price remains 19 c/lb
  (`src/farmbench/catalog/data/products/livestock.json`).
- **COW-06** still resolved: dry-off alert uses `dairyDryOffDue` (245) and
  `shouldDryOff` defaults to `CALIBRATED_DAIRY.dryPeriodDays` (60).
