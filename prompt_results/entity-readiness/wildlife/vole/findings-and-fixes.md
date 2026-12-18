# Findings and fixes — `vole` vertebrate pressure

Severity counts: **Critical 0 · High 1 · Medium 2 · Low 2** (total 5).

These are current-source findings re-derived from the code; the prior report in this
folder was used only as a historical lead. No source, test, catalog, config or lat.md
file was modified during the audit.

## WLD-VOL-01 — Stale sighting falls back to hidden pressure and status publishes an exact hidden-derived factor (Medium)

- **Evidence class:** source-verified.
- **Current behavior:** `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status.invoke`
  returns `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` as a
  full-precision unlabelled number (line 219). When the latest sighting is stale,
  `freshWildlifeObservation` returns `undefined`, `observedWildlifePressureStatus`
  correctly reports `pressure:null`/`stale:true`, yet lines 204–208 set
  `decisionValues = observation?.values ?? wildlifePressure(seed, state.clock, field)`,
  so the `recommendations` block is recomputed from the hidden seeded draw. This
  contradicts the design intent in `precision-agronomy.md#Vertebrate pests` that a
  stale sighting reports null rather than stale numbers and that observation noise
  never publishes hidden truth, and it weakens the "no free oracle" promise.
- **Impact:** an agent can recover exact hidden pressure/damage information from a
  read-only tool on a field whose only sighting is stale; economic recommendations
  are based on truth the agent was not meant to observe. Settlement is unaffected
  (the number is observation-only), so this is honesty/friction, not a money bug.
- **Exact fix:** in `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status.invoke`,
  (1) when `pressureStatus.stale === true`, set `decisionValues` to `undefined` and
  omit the `recommendations` block instead of calling `wildlifePressure`; (2) replace
  the exact `fieldDamageFactor` with a coarse band (e.g. `{damageBand:'none'|'low'|
  'medium'|'high', basis:'advisory-projection', settlementInput:false}`) derived from
  the fresh noisy observation, and keep the exact `wildlifeFieldFactor` call only in
  the engine path `agronomy.ts#fieldPestQuality`. Optionally carry `basis` through
  `observe.ts#FieldObservation.wildlifeObservation`'s existing advisory projection.
- **Positive regression:** on a field whose sole sighting is >30 days old,
  `get_wildlife_status` returns `observedPressure:null`, `stale:true`, no
  `recommendations`, and a labelled band rather than a precise factor.
- **Negative regression:** a field with a fresh sighting and no active control still
  returns the same `recommendations` shape and a non-oracle band; a never-scouted
  field still returns `fieldDamageFactor` equivalent to 1 (absent seam).

## WLD-VOL-02 — Payback guard prices the 0.18 cap, producing inflated, pressure-independent Economics (Low)

- **Evidence class:** source-verified (source arithmetic).
- **Current behavior:** `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies`
  (lines 330–333) and `#wildlifeTreatmentDecision` (364–375) set
  `maxYieldLossPct = min(MAX_WILDLIFE_DAMAGE_SHARE, damagePerAnimalDay * exposureDays)`.
  For `vole`, `0.05 × 120 = 6` so the cap 0.18 always binds. Every pressure that
  clears the ≈0.125 floor therefore yields `preventableLossCentsPerAcre = 100000×0.18×0.62 = 11,160`
  and `netBenefitCentsPerAcre = 9,760`, regardless of the actual observed pressure.
  The same cap-derived number sets the damage floor in `wildlifeFieldFactor` (line 522).
- **Impact:** an agent comparing control cost to avoided damage is shown a constant,
  best-case figure; low-pressure fields look as profitable to treat as peak fields.
  The `treat` boolean is still gated by the ≥0.125 floor, so this is misleading
  economics rather than an exploit.
- **Exact fix:** in `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies`,
  replace the cap-based `maxYieldLossPct` with an expected seasonal loss
  `E[uniform] × damagePerAnimalDay × Σ_{d=1..365} max(0,1-|d-peakDay|/spreadDays)`,
  divided by the horizon (or by the species exposure days), then clamp at
  `MAX_WILDLIFE_DAMAGE_SHARE`; keep `pests.ts#economicThresholdPressure` as the
  formula authority. Mirror the same expected-loss input in
  `#wildlifeTreatmentDecision.maxLossPct` so `preventableLossCentsPerAcre` scales with
  observed pressure. Preserve the 0.18 cap as the upper bound.
- **Positive regression:** a scouted `vole` pressure of 0.13 yields a preventable loss
  near `0.13 × 0.05 × exposure × 100000` (not 11,160), and a below-floor sighting
  produces `treat:false` with a small `preventableLossCentsPerAcre`.
- **Negative regression:** a peak-day pressure (≈1.0) is still capped at 0.18 and
  still returns `treat:true` for `rodent_control`; the 0.18 constant remains the
  ceiling in `wildlifeFieldFactor`.

## WLD-VOL-03 — No paired careful-vs-control proof of `vole` profitability (High, evidence gap)

- **Evidence class:** source-verified absence; **not runtime-probed**.
- **Current behavior:** the wiring is present (control cost posts, damage reduces
  `cropStand.cumulativeQuality`, harvest reads that quality), but no paired artifact
  in the audited source demonstrates that installing `rodent_control` on a `vole`
  host field yields a higher harvested lot value than not installing it on the same
  seed/year, and no `vole` counterfactual was run here. Generic reference profitability
  and one seed cannot establish entity profitability.
- **Impact:** economic viability is **Not verifiable**; the benchmark cannot claim an
  agent that reasons about the threshold is rewarded for `vole` specifically.
- **Exact fix:** add a fixed-seed paired regression under
  `tests/unit/engine/wildlife-vole-economics.test.ts` (or extend the sanctioned
  `docs/reference/scripted-year-baseline.json` lens harness) that runs the same
  seeded alfalfa/corn/soybean stand for 365 days with and without `rodent_control`,
  installs via `installWildlifeControl` with `requireEconomicPayback:true`, and
  asserts the treated run has higher `cropStand.cumulativeQuality` and harvested-lot
  `valueCents` net of the control cost on a peak-season seed. Publish both NAVs and
  the delta in the reference artifact; do not infer a universal profit claim.
- **Positive regression:** paired seed where untreated `cumulativeQuality` is lower and
  treated net value exceeds untreated by the control cost.
- **Negative regression:** the same test with a bird-netting control shows no `vole`
  suppression (target-only), and a low-pressure seed shows the payback guard refusing
  the install with `BELOW_ECONOMIC_THRESHOLD`.

## WLD-VOL-04 — `scout_wildlife` bypasses the owner-hour capacity that `scout_field` enforces (Medium)

- **Evidence class:** source-verified.
- **Current behavior:** `src/farmbench/tools/registry/wildlife.ts#scout_wildlife.invoke`
  charges `scoutingCostCents(field.acres)` and returns `INSUFFICIENT_FUNDS` when cash
  is short (lines 48–59), but it never calls `ownerHoursToday`/`addOwnerHours` nor
  checks `MAX_OWNER_WORK_HOURS_PER_DAY`. In contrast
  `src/farmbench/tools/registry/info-economy.ts#scout_field` computes
  `ownerHours = scoutingOwnerHours(field.acres)` (line 663), checks
  `ownerHoursError` → `NO_OPERATOR` (675–678) and calls `addOwnerHours` (760).
  `precision-agronomy.md` states scouting "consumes owner hours" generally.
- **Impact:** an agent can scout an unlimited number of wildlife fields in one
  phase/day for cash alone, bypassing the daily owner-hour budget and booking no
  labor. This is a capacity/economic inconsistency between two advertised scouting
  tools, not a state-corruption bug.
- **Exact fix:** in `src/farmbench/tools/registry/wildlife.ts`, import
  `scoutingOwnerHours` from `../../engine/scouting.ts` and `addOwnerHours`,
  `ownerHoursToday`, `MAX_OWNER_WORK_HOURS_PER_DAY` from `./info-common.ts`; compute
  `ownerHours = scoutingOwnerHours(field.acres)`; refuse with `NO_OPERATOR` and
  `{ownerHoursToday, requestedHours, limitHours}` when
  `ownerHoursToday(state) + ownerHours > MAX_OWNER_WORK_HOURS_PER_DAY`; and wrap the
  committed cash-posting state with `addOwnerHours(...)` before returning `OK`.
  Keep the zero-draw/no-charge branch free of any hour charge.
- **Positive regression:** after the daily owner-hour budget is nearly consumed,
  `scout_wildlife` returns `NO_OPERATOR` with published hours and cash is unchanged;
  a successful scout increases `workedHoursToday` by `scoutingOwnerHours(acres)`.
- **Negative regression:** a paid wildlife scout with ample hours posts the same cash
  and observation values as before, and an all-zero scout on an unseamed field still
  charges neither cash nor hours.

## WLD-VOL-05 — `enforcePayback` is advertised by the schema but silently ignored (Low)

- **Evidence class:** source-verified.
- **Current behavior:** `src/farmbench/tools/input-schema-fallbacks.ts` lines 112–117
  list `enforcePayback`/`enforce_payback` for `install_wildlife_control`, and these
  keys are in `COMMON_TOOL_ARG_KEYS` (1202–1203) with a generated snake→camel alias
  (`registry-types.ts` 233–262). `schemaWithExtraArgs` therefore exposes them to
  providers. The handler at `registry/wildlife.ts#install_wildlife_control.invoke`
  (147–177) reads only `advisoryOnly` (line 160) and does not echo `enforcePayback` in
  `ignoredArgs`, violating the ignored-argument policy in `tool-domains.md` for this
  tool. The failure direction is fail-safe (guard stays enforced), so severity is Low.
- **Impact:** an agent following the advertised alias to waive or reinforce the payback
  guard sees no effect and no explanation; material agent friction and schema drift.
- **Exact fix:** in `registry/wildlife.ts#install_wildlife_control.invoke`, either
  (a) honor the mirrored alias with
  `requireEconomicPayback: input['advisoryOnly'] !== true && input['enforcePayback'] !== false`,
  or (b) keep semantics unchanged and add `enforcePayback`/`enforce_payback` to the
  result's `ignoredArgs` alongside the documented `advisoryOnly` route. Update the
  tool description to name a single authority.
- **Positive regression:** `enforcePayback:false` (or the documented `advisoryOnly:true`)
  records a below-threshold install when intended, or is explicitly echoed as ignored.
- **Negative regression:** an omitted flag still enforces payback by default and a
  below-threshold `rodent_control` install returns `BELOW_ECONOMIC_THRESHOLD`.

## Resolved since prior audit (do not re-report as open)

Current source confirms the post-remediation notes in the audit prompt:

| Prior id | Resolution verified in current source |
| --- | --- |
| WLD-*-09 / WLD-*-05 | `registry/wildlife.ts#install_wildlife_control` declares `advisoryOnly:{type:'boolean'}` (lines 140–146) and passes `requireEconomicPayback: input['advisoryOnly'] !== true` (default enforcement, line 160). |
| WLD-*-03 / WLD-*-04 | `wildlife.ts#economicThresholdForSpecies` is the single species threshold authority (320–337) and `#wildlifeTreatmentDecision` reports acre-scaled `preventableLossCents` and `netBenefitCents` (387–400). |
| WLD-*-08 | `wildlife.ts#recordWildlifeObservation` returns `{ok:true, state, recorded:false}` for an all-zero observation on an unseamed field (796–803); `scout_wildlife` returns `NO_WILDLIFE_OBSERVATION` with `costCents:0` and no seam/charge (registry/wildlife.ts 78–93). |

The vole-specific prior findings WLD-V1 and WLD-V2 remain open as WLD-VOL-01 and
WLD-VOL-02 respectively; prior WLD-V3 remains open as an evidence gap WLD-VOL-03.
All other prior claims were re-derived from current source rather than carried over.
