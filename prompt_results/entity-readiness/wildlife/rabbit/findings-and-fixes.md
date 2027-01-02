# Findings and fixes

Re-derived from the current tree on 2026-12-30 for `prompts/plan-prompt/wildlife-05-rabbit.md`.
Evidence class for every item below: `source-verified` (no runtime probe).

Severity scale: Critical / High / Medium / Low.

---

## RAB-01 — High — Hidden pressure leaks through status and observation

**Where**
- `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` (lines 181–285), field
  `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` (line 219).
- `src/farmbench/tools/registry/wildlife.ts` lines 208–214: `decisionValues =
  observation?.values ?? (field.wildlife === undefined ? undefined :
  wildlifePressure(seed, state.clock, field))`.
- `src/farmbench/engine/observe-alerts.ts` line 4678:
  `fieldFactor: wildlifeFieldFactor(field, state.clock, seed)` inside the per-field
  `wildlifeObservation` block.

**Why it matters**
`wildlifeFieldFactor` is the hidden seeded truth. Publishing it as
`fieldDamageFactor`/`fieldFactor` hands an agent the exact per-day damage multiplier
(and, because rabbit is the only host-effective species on a rabbit crop, the hidden
rabbit pressure up to rounding). When a sighting is stale (>30 days) or absent while
the seam exists, `get_wildlife_status` also recomputes the recommendation table and
`economicPayback` from exact `wildlifePressure` instead of refusing to answer. This
violates the "observation noise must never publish hidden truth" and "no hidden state
or free oracle" gates.

**Fix**
- In `get_wildlife_status`, drop `fieldDamageFactor`.
- In the `decisionValues` fallback, only use `freshWildlifeObservation(field,
  clock)?.values`; omit `recommendations` and per-control `economicPayback` when there
  is no fresh sighting (surface `staleObservation: true` and
  `enablingTool: 'scout_wildlife'` instead).
- In `observe-alerts.ts`, omit `fieldFactor` from `wildlifeObservation` or replace it
  with a bounded noisy estimate derived from the fresh observation only.

**Regression scenarios**
- Positive: `get_wildlife_status` after a fresh scout returns noisy
  `observedPressure`, no `fieldDamageFactor`, and recommendations derived from the
  stored noisy values only.
- Negative: age the sole observation past 30 days; the status tool returns
  `pressure: null`, `staleObservation: true`, no recommendations, and does not vary
  when the seed changes.

---

## RAB-02 — High — Install payback gate reads hidden pressure on a stale sighting

**Where**
- `src/farmbench/engine/wildlife.ts#installWildlifeControl` lines 799–814:
  `observations = freshWildlifeObservation(...)?.values ?? (field.wildlife === undefined
  ? undefined : wildlifePressure(options.seed ?? 'farmbench', clock, field))`.

**Why it matters**
With a seam already present but no fresh sighting, `install_wildlife_control` (default
`requireEconomicPayback: true`) evaluates `decision.treat` against the hidden draw.
That makes success/refusal of the purchase a side channel for hidden state and can
refuse a rational purchase or approve an unjustified one based on truth the agent has
not observed. By contrast a never-scouted field passes `observations = undefined` and
is refused as below threshold — so the gate's meaning differs by hidden history.

**Fix**
- Require `freshWildlifeObservation`; when absent, take the "no evidence" branch and
  return `BELOW_ECONOMIC_THRESHOLD` with `{ reason: 'NO_FRESH_OBSERVATION',
  enablingTool: 'scout_wildlife' }` (or a dedicated registered code) unless
  `advisoryOnly: true`.
- Remove the `wildlifePressure` fallback from the install decision entirely.

**Regression scenarios**
- Positive: fresh scout with pressure above threshold permits installation and the
  decision's threshold/totals are echoed.
- Negative: a field with a stale observation and seed-dependent hidden pressure does
  not change install outcome when the seed changes; result is
  `BELOW_ECONOMIC_THRESHOLD` with `enablingTool: 'scout_wildlife'` and no ledger
  entry.

---

## RAB-03 — Medium — Threshold/payback arithmetic contradicts the live damage path

**Where**
- `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` lines 411–432
  (`maxYieldLossPct: Math.min(MAX_WILDLIFE_DAMAGE_SHARE, profile.damagePerAnimalDay *
  wildlifeExposureDaysForSpecies(speciesId))`).
- `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` lines 434–498.
- `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` lines 595–629 (per-day
  `speciesPressure * damagePerAnimalDay * remaining`, capped at 0.18 per tick).

**Why it matters**
For rabbit, `damagePerAnimalDay * exposureDays = 0.035 × 90 = 3.15`, so
`maxYieldLossPct = 0.18`. The threshold is therefore
`cost / (cropValue × 0.18 × efficacy) = 900 / 6840 ≈ 0.132` for the repellent. But the
live path applies `0.035 × pressure` every day for up to 90 days (and compounds
through `dailyQualityProduct`), subject only to a per-tick 0.18 cap that rabbit alone
can never reach (`0.035 < 0.18`). The advertised `preventableLossCentsPerAcre` and
`netBenefitCentsPerAcre` (at most `$68.40/acre`) therefore do not match either the
season-long avoided loss or the 30-day life of the repellent. A conservative
threshold and a wrong `netBenefit` reported to the agent is materially misleading
economics.

**Fix**
- Give `economicThresholdForSpecies` one season-integrated authority: sum the
  triangular band over the vulnerable window (or over the chosen control's
  `persistenceDays` for benefit) of `band(day) × damagePerAnimalDay × efficacy(day)`,
  then apply whichever cap represents the intended settlement loss.
- Reuse that same function inside both `wildlifeTreatmentDecision` and
  `wildlifeFieldFactor` so the break-even and `netBenefit` figures are the values the
  settlement path actually uses.

**Regression scenarios**
- Positive: compute the threshold for rabbit + repellent and check that the
  cumulative rabbit damage factor built from the same `wildlifeFieldFactor` at the
  break-even pressure equals one repellent purchase cost.
- Negative: raising `MAX_WILDLIFE_DAMAGE_SHARE` changes both the threshold and the
  reported avoided loss in lockstep; a control whose `persistenceDays` is 30 is not
  credited with 90 days of exposure.

---

## RAB-04 — Medium — Only rabbit control is short-lived, multi-target and decays to 11%

**Where**
- `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` lines 131–172 (`repellent` is
  the only profile listing `rabbit` in `targetIds`: `['deer','rabbit','goose']`,
  `costCentsPerAcre: 900`, `efficacy: 0.38`, `persistenceDays: 30`,
  `habituationPerDay: 0.009`).
- `src/farmbench/engine/wildlife.ts#controlEfficacy` lines 363–384.

**Why it matters**
Rabbit has no exclusion fence, netting or durable physical option. The only available
suppression starts at 38% and decayed efficacy at day 30 is
`0.38 − 30 × 0.009 = 0.11` (about 11%), then expires at day 31. Even in the first
instance the control covers less than a third of the 90-day vulnerable window, so
most of the seasonal pressure is uncontrolled and reapplication is both necessary and
capped at four active controls. This is a partial mechanic, not a rabbit control
programme.

**Fix**
- Add a rabbit-targeted, longer-lived control to `WILDLIFE_CONTROLS` (for example a
  rabbit-specific exclusion fence with 180–365 day persistence) and publish it in
  `wildlifeControlCatalogue` and the observation catalogue automatically (both read the
  same table).
- Keep `habituationPerDay` and persistence honest and re-derive
  `economicThresholdForSpecies` from the new table.

**Regression scenarios**
- Positive: a rabbit exclusion control appears in the observation catalogue with its
  cost, targets, efficacy and 180+ day persistence, and installs at the published cost.
- Negative: attempting to install `deer_fence` or `rodent_control` on a rabbit-only
  observation does not suppress rabbit damage (`wildlifeDamageRemainingForSpecies`
  returns 1).

---

## RAB-05 — Low — `enforcePayback` alias declared but ignored by the handler

**Where**
- `src/farmbench/tools/input-schema-fallbacks.ts` lines 113–118
  (`install_wildlife_control: ['enforcePayback','enforce_payback','advisoryOnly','advisory_only']`),
  merged into the generated schema by `fallbackArgKeysFor` (lines 1590–1613).
- `src/farmbench/tools/registry/wildlife.ts` lines 151–163: the handler reads only
  `input['advisoryOnly']`; it never reads `enforcePayback`.

**Why it matters**
The tool advertises an argument that has no effect and is not echoed in `ignoredArgs`,
which breaks the registry's "every declared tool argument is honoured or rejected"
policy and invites an agent to believe it can opt out of the guard with
`enforcePayback: false`.

**Fix**
- In `install_wildlife_control`, read `enforcePayback` when present with explicit
  precedence (`advisoryOnly` wins) and echo the resolution in `data`, or remove
  `enforcePayback`/`enforce_payback` from the `CROSSFIX_HANDLER_ARG_KEYS` entry for
  `install_wildlife_control`.

**Regression scenarios**
- Positive: calling with `enforcePayback: false` on a below-threshold field records
  the control only if that is the documented semantic (and reports it), or is
  rejected by schema validation if removed.
- Negative: `ignoredArgPolicyReport` lists no unclassified argument for
  `install_wildlife_control`.

---

## RAB-06 — Low — Rabbit seasonal band outruns its vulnerable window by 79 days

**Where**
- `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` lines 73–87:
  `peakDay: 60`, `spreadDays: 110`, `vulnerableFromDay: 0`, `vulnerableToDay: 90`.
- `src/farmbench/engine/wildlife.ts#wildlifePressure` lines 260–269 (window gate) and
  `#wildlifeFlockPhase` lines 95–118.

**Why it matters**
`peakDay + spreadDays = 170`, but the pressure gate zeroes anything after day 90.
The two published season descriptors disagree: a UI or agent consuming `spreadDays`/
`peakDay` alone would believe rabbit season runs 79 days longer than the damage model
allows. `wildlifeFlockPhase` masks this by checking the window first, so no current
runtime error results; it is a calibration/documentation drift.

**Fix**
- Set rabbit `spreadDays` to 90 (the half-window) or `90 − 60 = 30` for the
  symmetric active half-width, and update the `WILDLIFE_PROFILES` sync comment plus
  `lat.md/precision-agronomy.md` prose; alternatively document that `spreadDays` is a
  pre-clip band and expose an explicit `bandEndDay`.

**Regression scenarios**
- Positive: for `rabbit`, `peakDay + spreadDays` equals `vulnerableToDay` (or the
  published band-end field matches), and `wildlifeFlockPhase` reports `absent` on day
  91 and `leaving` on day 90.
- Negative: an out-of-window day (day 91) still yields zero pressure for every seed.

---

## RAB-07 — Low — Insufficient-cash and cap rejections lack recovery detail

**Where**
- `src/farmbench/tools/registry/wildlife.ts` lines 176–178: install failure returns
  `{ state, code: result.code, data: { fieldId, controlId } }`.
- Compare `scout_wildlife` lines 56–66, which returns
  `enablingTool: 'borrow_operating_line'`, `requiredCents`, `cashCents`.

**Why it matters**
For `INSUFFICIENT_FUNDS` the agent is not told how much cash is missing or which tool
can supply it; `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED` and
`BELOW_ECONOMIC_THRESHOLD` give no next-step hint. All are non-destructive and
recoverable in principle, but the recovery path is harder to reach than in the sibling
scout handler.

**Fix**
- Have `installWildlifeControl` return structured rejection metadata (required cost,
  active controls, threshold/pressure comparison) and have the registry handler attach
  `enablingTool: 'borrow_operating_line'` on `INSUFFICIENT_FUNDS` and
  `enablingTool: 'scout_wildlife'` on `BELOW_ECONOMIC_THRESHOLD`, matching the scout
  handler.

**Regression scenarios**
- Positive: install with `cashCents` below cost returns `INSUFFICIENT_FUNDS` with
  `requiredCents`, `cashCents` and `enablingTool: 'borrow_operating_line'`; state and
  ledger are unchanged.
- Negative: install without a fresh scout returns `BELOW_ECONOMIC_THRESHOLD` with
  `enablingTool: 'scout_wildlife'` and no ledger entry.

---

## RAB-08 — Low — Scout noise can erase low pressure and skip seam activation; `noiseMultiplier` is ignored

**Where**
- `src/farmbench/engine/wildlife.ts#wildlifeObservation` lines 278–320
  (`noise = (raw - 0.5) * 0.5 * clampedNoise`, values clamped at 0), and
  `#recordWildlifeObservation` lines 878–886 (all-zero on an unseamed field returns
  `recorded: false`).
- `src/farmbench/tools/registry/wildlife.ts` lines 51–52 (`const noiseMultiplier = 1;
  ...`) and lines 91–101 (returns `ignoredArgs: ['noiseMultiplier']`).

**Why it matters**
Noise spans ±0.25, so a hidden pressure of 0.2 on a host crop can round to observed
zero; on an unseamed field that returns `NO_WILDLIFE_OBSERVATION` without activating
the damage model, even though the hidden pressure is above the 0.132 threshold. The
model is `0.035` per animal-day and the observation is designed to be noisy, but the
all-zero short-circuit makes activation a coin flip for low pressures. Separately the
declared `noiseMultiplier` argument is accepted and silently overridden to 1; it is
echoed as ignored, which is at least honest but the schema advertises it.

**Fix**
- Keep the all-zero no-op (it is the resolved WLD-*-08 contract), but decouple
  activation from the noisy draw: `NO_WILDLIFE_OBSERVATION` should still record the
  sighting whenever the hidden pressure is above the species threshold, or return an
  explicit `lowConfidence` flag when a sampled value clamps to zero.
- Remove `noiseMultiplier`/`noise_multiplier` from the `scout_wildlife` schema (or
  honour it within the 0.5–2 clamp).

**Regression scenarios**
- Positive: a host field with hidden pressure just above the threshold still activates
  the seam on the first scout even if the noisy value rounds to zero, or the response
  states `belowDetection`.
- Negative: an out-of-season host field still returns `NO_WILDLIFE_OBSERVATION` with no
  charge and no seam.

---

## RAB-09 — Low — Expired controls are dropped from persisted state on reinstall

**Where**
- `src/farmbench/engine/wildlife.ts#installWildlifeControl` lines 765–768: `const
  controls = (field.wildlife?.controls ?? []).filter((control) =>
  controlEfficacy(control, clock) > 0);` and the rewritten `wildlife.controls` at
  lines 829–838.

**Why it matters**
Installing a new control silently purges every expired record from `field.wildlife`,
so an agent cannot see the history of what was installed and when. The cap is correctly
active-only, but history is lost without an explicit notice.

**Fix**
- Persist expired controls separately (e.g. a bounded `controlHistory`) or keep records
  and count only active ones against `MAX_WILDLIFE_CONTROLS_PER_FIELD`; also emit a
  notice when an expired record is retired.

**Regression scenarios**
- Positive: an expired control remains readable (with `expired: true`) in
  `get_wildlife_status` and the observation controls list after a reinstall.
- Negative: the active-control cap of four still counts only controls with
  `controlEfficacy > 0`.

---

## Notes on resolved items (not open)

- WLD-*-09/05: `install_wildlife_control` declares `advisoryOnly` and the handler
  passes `requireEconomicPayback: input['advisoryOnly'] !== true` (lines 132–163).
- WLD-*-03/04: `economicThresholdForSpecies` is the single threshold authority and
  `wildlifeTreatmentDecision` reports acre-scaled totals (lines 411–498).
- WLD-*-08: an all-zero scout on an unseamed field returns unchanged state and charges
  no fee (`scout_wildlife` lines 78–92; `recordWildlifeObservation` lines 878–886).

---

## Implementation status (2027-01-02)

All nine open findings were re-derived against the current tree and implemented. Every
item is **Implemented and verified**; nothing is Blocked.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| RAB-01 | High | Implemented and verified | `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` now publishes only the sighting-derived `fieldDamageFactor`/`damageShare`/`damageBreakdown` from `wildlifeObservedDamageBreakdown`, returns null/empty on a stale sighting and omits recommendations (naming `scout_wildlife`); `src/farmbench/engine/observe-alerts.ts` `wildlifeObservation.fieldFactor` is derived from `freshWildlifeObservation` only; neither read falls back to hidden `wildlifePressure`. | `tests/unit/entity-readiness/wildlife-rabbit.test.ts` RAB-01; existing `stale sightings omit recommendations…`, `wildlife-goose/deer/crow` tests. |
| RAB-02 | High | Implemented and verified | `src/farmbench/engine/wildlife.ts#installWildlifeControl` requires a fresh sighting when `requireEconomicPayback` is true and returns `SCOUT_REQUIRED` (`enablingTool: 'scout_wildlife'`); the hidden-pressure fallback is gone. | `wildlife-rabbit.test.ts` RAB-02; `agent-readiness-v6-vertebrate-pest-farmer.test.ts` `install payback enforcement requires a fresh sighting`. |
| RAB-03 | Medium | Implemented and verified | `economicThresholdForSpecies` now solves the season-integrated protected share (`wildlifeMeanDailyDeficit` / `wildlifeProtectedSeasonShare` / `wildlifeSeasonLossShare`), and `wildlifeTreatmentDecision` reuses that authority for threshold, preventable loss and acre-scaled totals; `wildlifeFieldFactor` uses the same per-day weighted band. | `wildlife-rabbit.test.ts` RAB-03; `wildlife-goose.test.ts` WLD-GOOSE-01. |
| RAB-04 | Medium | Implemented and verified | Added `rabbit_fence` ("Rabbit exclusion fencing", `targetIds: ['rabbit']`, 3,200¢/ac, 0.72 efficacy, 240-day persistence, 0.0005 habituation) to `WILDLIFE_CONTROLS`; it flows automatically into `wildlifeControlCatalogue`, the observation catalogue and the install schema; `cheapestControlForSpecies('rabbit')` remains `repellent` so existing thresholds do not move. | `wildlife-rabbit.test.ts` RAB-04 (published, durable, suppresses rabbit only, non-target controls leave remaining damage at 1). |
| RAB-05 | Low | Implemented and verified | `src/farmbench/tools/registry/wildlife.ts#install_wildlife_control` reads `enforcePayback`/`enforce_payback` via `booleanArgAny`, gives `advisoryOnly` precedence, echoes `enforcePayback` and `advisoryOnly` in `data`; the fallback arg table and audited-arg entries classify both keys as `honoured`. | `wildlife-rabbit.test.ts` RAB-05/07; `agent-readiness-v6-vertebrate-pest-farmer.test.ts` VP-62-1; deer/goose enforcePayback tests. |
| RAB-06 | Low | Implemented and verified | Added `wildlifeBandStartDay` / `wildlifeBandEndDay` (band clipped to the vulnerable window) and published `bandStartDay`/`bandEndDay` in `buildObservation().wildlife.species` and the per-field `wildlifeObservation.species[]`. Rabbit's clipped band reports 0–90 (`peakDay + spreadDays = 170` stays documented as the pre-clip band). `wildlifeFlockPhase` already reports `leaving` on day 90 and `absent` on day 91. | `wildlife-rabbit.test.ts` RAB-06. |
| RAB-07 | Low | Implemented and verified | `installWildlifeControl` returns `{ enablingTool, requiredCents, cashCents }` on `INSUFFICIENT_FUNDS`, `{ enablingTool, activeControlId }` on `DUPLICATE_CONTROL`, `{ enablingTool, activeControls, maxControlsPerField }` on `RECORD_CAP_EXCEEDED`, and threshold metadata on `BELOW_ECONOMIC_THRESHOLD`; the registry handler preserves them. The dispatcher exposes the public code `INSUFFICIENT_CASH` with `rawCode: 'INSUFFICIENT_FUNDS'` and keeps `enablingTool: 'borrow_operating_line'`. | `wildlife-rabbit.test.ts` RAB-05/07 (insufficient-cash metadata, no ledger entry); `wildlife-goose.test.ts` WLD-GOOSE-06. |
| RAB-08 | Low | Implemented and verified | `scout_wildlife` now honours a caller-supplied `noiseMultiplier`/`noise_multiplier` within the published 0.5–2 clamp and echoes the effective value instead of returning it in `ignoredArgs`; an in-season host scout records its sighting through `recordWildlifeObservation(..., { allowZero: true })` even when the noisy draw rounds to zero, so seam activation does not depend on a lucky noise roll, and reports `belowDetection: true`. Out-of-season/non-host scouts still return `NO_WILDLIFE_OBSERVATION` with no charge or seam. | `wildlife-rabbit.test.ts` RAB-08; `wildlife.test.ts` `scout_wildlife charges owner hours and honours the bounded noise multiplier`; `wildlife-scout-noop.test.ts`. |
| RAB-09 | Low | Implemented and verified | `WildlifeFieldState.controlHistory` (bounded by `MAX_WILDLIFE_CONTROL_HISTORY_PER_FIELD = 16`) retains expired controls when `installWildlifeControl` retires them; the install response reports `retiredControls`/`controlHistoryRetained`; `get_wildlife_status.controls` and the per-field observation controls list include retired records with `expired: true`; the active cap still counts only `controlEfficacy > 0`; invariants validate history ids/bounds. | `wildlife-rabbit.test.ts` RAB-09 (engine + observation); `wildlife.test.ts` `expired controls and stale observations are recycled…`. |

### Stale reference artifacts (documented, not regenerated)

- The dated provider tool manifests under `docs/reference/tools/` (`field-work-17.json`
  `scout_wildlife`, `field-work-18.json` `install_wildlife_control`,
  `field-work-19.json` `get_wildlife_status`) pre-date this pass. The `scout_wildlife`
  and `get_wildlife_status` descriptions and the `install_wildlife_control` response
  fields changed, and the wildlife observation catalogue gained `bandStartDay`/
  `bandEndDay`, so those manifests will drift until regenerated
  (`bun run api:manifest` was intentionally not run). Strict response-shape snapshot
  comparisons against those files are no longer valid proof of current output.

### Intentional behaviour changes

- The public `scout_wildlife` tool now applies the caller's bounded `noiseMultiplier`
  instead of echoing it in `ignoredArgs` (two existing tests were updated to the new
  contract).
- An in-season host scout with an all-zero noisy reading now activates the wildlife
  seam and reports `belowDetection: true` rather than silently skipping activation.
- `WILDLIFE_CONTROLS` gained a sixth product (`rabbit_fence`); the arithmetic of the
  previous five profiles is unchanged.
- `scout_wildlife` description and `get_wildlife_status` description were corrected to
  describe the sighting-derived factor and the bounded noise parameter.

