# Findings and fixes — crow

Severity key (per prompt): Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

All findings below are **source-verified** unless labelled otherwise. No fix was applied to source during this audit; fixes are proposals with exact file/symbol targets.

---

## CRW-01 — Stale sighting falls back to hidden seeded pressure to authorise cash and recommendations (High)

- **Stages:** 4, 5, 7.
- **Evidence:** `src/farmbench/engine/wildlife.ts#installWildlifeControl` lines 691–695 computes `observations = freshWildlifeObservation(field, clock)?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(options.seed ?? 'farmbench', clock, field))`. When a field has a seam but its last sighting is older than 30 days, this substitutes the hidden seeded draw into `wildlifeTreatmentDecision`, and the tool default `requireEconomicPayback = true` (`tools/registry/wildlife.ts` line 160) can therefore post a cash purchase on hidden truth. The same fallback appears in `tools/registry/wildlife.ts#get_wildlife_status` lines 204–208 (`decisionValues`), producing per-control `recommendations` even though `observedPressure` is correctly `null`. This is a trust-boundary break: the prompt requires that observation noise never publish hidden truth and that reachability never involve hidden state.
- **Exact fix:**
  1. `src/farmbench/engine/wildlife.ts#installWildlifeControl`: delete the `wildlifePressure` fallback. Set `observations = freshWildlifeObservation(field, clock)?.values`; when undefined and `options.requireEconomicPayback === true`, return `{ ok:false, code:'FRESH_OBSERVATION_REQUIRED' }` before cost/ledger. Keep the hidden draw only for the damage path (`wildlifeFieldFactor`), never for an economic decision.
  2. `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status`: set `decisionValues = observation?.values` and emit `recommendations: null` (with `enablingTool:'scout_wildlife'`, `reason:'stale-or-missing-observation'`) when there is no fresh sighting; never call `wildlifePressure` from this handler.
  3. Register `FRESH_OBSERVATION_REQUIRED` in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (and classify as a domain rejection) so the dispatcher reports `rejected`, not `HARNESS_ERROR`.
- **Positive regression:** a seamed crow host field with a >30-day-old sighting, below-threshold hidden pressure → `get_wildlife_status` returns `observedPressure:null`, `recommendations:null`, and a default install returns `FRESH_OBSERVATION_REQUIRED` with unchanged cash and no ledger row.
- **Negative regression:** a fresh crow sighting on the same field yields byte-identical recommendations, install decision and cash movement to today's behavior.

## CRW-02 — `get_wildlife_status` publishes an exact hidden-pressure-derived `fieldDamageFactor` (Medium)

- **Stages:** 4, 6.
- **Evidence:** `tools/registry/wildlife.ts#get_wildlife_status` line 219: `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)`. `wildlifeFieldFactor` recomputes hidden seeded pressure, so the read publishes an exact 3-dp multiplier (e.g. 0.820) derived from a draw the agent is explicitly not allowed to see, even when `observedPressure` is `null` and `stale:true`. This contradicts `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure` ("hidden pressure stays authoritative" for damage, but sightings "never publish hidden truth") and the advisory-basis rule.
- **Exact fix:** in `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status`, replace the exact factor with a coarse advisory field guarded by freshness: when no fresh observation, emit `fieldDamageFactorBand: 'unknown' | 'low' | 'elevated'` (derived from the *observed* pressure band) with `basis:'advisory-projection'`, `settlementInput:false`, `enablingTool:'scout_wildlife'`, and omit `fieldDamageFactor`; when fresh, publish the exact factor only if labelled with the same advisory basis. Do not change `agronomy.ts#fieldPestQuality` (the settlement path keeps its exact multiplier).
- **Positive regression:** stale crow field → no `fieldDamageFactor` key, band reported, agent cannot invert the multiplier to recover the hidden draw.
- **Negative regression:** fresh crow field → band/exact factor agrees with the agronomy multiplier and all existing status consumers still render.

## CRW-03 — Seasonal band runs 39 days past crow's vulnerable window (Medium)

- **Stages:** 2, 4, 6.
- **Evidence:** `wildlife.ts#wildlifePressure` gives crow a positive band for days 101–299 (`peakDay 200`, `spreadDays 100`), while `#wildlifeVulnerableOnDay` limits damage to days 40–260. `wildlifeFieldFactor` skips days 261–299, so damage is exactly 1 there, yet `scout_wildlife`, `wildlifeAlerts` and `get_wildlife_status` can report material observed pressure and recommend `bird_netting` on those days. Source arithmetic: day 270 → band 0.30, a 0.8 draw gives 0.24 observed pressure; no damage, but a plausible purchase signal.
- **Exact fix:** either (a) align the profile so the band ends within the vulnerable window (set crow `spreadDays` so `peakDay + spreadDays ≤ vulnerableToDay`, i.e. ≤ 60, or move `peakDay`/`vulnerableToDay`), with a matching doc update in `lat.md/precision-agronomy.md`; or (b) preferred, gate every agent-facing pressure read on `wildlifeVulnerableOnDay(id, field, clock)` in `wildlife.ts#wildlifeObservation`, `#observedWildlifePressure`, `#wildlifeAlerts` and `tools/registry/wildlife.ts#get_wildlife_status`, and add `outsideVulnerableWindow:true`, `enablingTool:'harvest_field'` (for mature stands) or `'scout_wildlife'` to the readout.
- **Positive regression:** planted corn field on day 270 → published crow pressure 0, no `crop_damage` alert, no netting recommendation, `fieldDamageFactor` 1.
- **Negative regression:** day 200 peak on a planted host field still publishes pressure, accrues damage, and still raises the high-pressure alert/complaint.

## CRW-04 — Sunflower harvest bird loss is decoupled from seeded crow pressure (Medium)

- **Stages:** 4, 8.
- **Evidence:** `wildlife.ts#birdDamagePctForExposure` lines 448–461 returns `daysPastMaturity × 0.8 × (1 − nettingRemaining)` capped at 30%; it never reads `wildlifePressure`, the crow profile or the season. Callers `crop-completion-harvest.ts#applyHarvestCompletion` (line 1247), `crop-zone-commit.ts` (line 448), `observe-alerts.ts` (lines 1458, 3944) all use the same decoupled helper. Netting suppression comes from `wildlifeDamageRemainingForSpecies(field,'crow',clock)`, so a control changes the loss, but the loss itself is independent of the seeded crow pressure this audit is about.
- **Exact fix:** add a seed/state-derived crow-exposure input to `birdDamagePctForExposure`, e.g. `crowExposure` from the current-season `wildlifePressure` peak or a `wildlifeExposureDaysForSpecies('crow')`-scaled expected pressure, and multiply the accrual: `raw = days × BIRD_DAMAGE_PCT_PER_DAY × crowExposure × (1 − netted)`. Thread the same value through all four callers (harvest whole-field, zone commit, bird alert, field observation) so the readout and lot stay equal. If the intent is a separate maturity-only hazard, publish it as a distinct `maturityBirdExposure` basis rather than under the crow profile.
- **Positive regression:** zero seeded crow pressure on a mature unnetted sunflower stand past harvest window → `birdDamagePct = 0` on the lot and no bird alert.
- **Negative regression:** peak crow pressure, unnetted, past maturity → loss equals the published exposure estimate and netting reduces it by the profile efficacy.

## CRW-05 — `enforcePayback` alias is advertised and normalized but ignored by the install handler (Low)

- **Stages:** 3, 5, 7.
- **Evidence:** `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME.install_wildlife_control` (lines 112–117) declares `enforcePayback`, `enforce_payback`, `advisoryOnly`, `advisory_only`; `registry-types.ts#TOOL_ARG_ALIASES` (generated from `EXTRA_DECLARED_ARG_KEYS`, lines 233–236, 270–272) mirrors snake→camel. But the handler reads only `input['advisoryOnly']` (`tools/registry/wildlife.ts` line 160). `enforcePayback:false` therefore does not relax the guard, and `enforcePayback:true` adds nothing over the default — a declared capability that is silent at dispatch (`unsupportedToolArgs` treats it as honoured via the shared migration vocabulary in default mode).
- **Exact fix:** in `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` install handler, resolve both knobs explicitly: `const advisoryOnly = input['advisoryOnly'] === true || input['advisory_only'] === true; const enforce = input['enforcePayback'] !== false && input['enforce_payback'] !== false;` then pass `requireEconomicPayback: enforce && !advisoryOnly`. Alternatively delete `enforcePayback`/`enforce_payback` from the per-tool table and add them as `echoed` in `AUDITED_TOOL_ARG_KEYS` with `ignoredArgs` so the policy is honest.
- **Positive regression:** `enforcePayback:false` (or `advisory_only:true`) on a below-threshold crow observation records the install with `economicPaybackAdvisoryOnly:true`; `enforcePayback:true` keeps the guard.
- **Negative regression:** an omitted flag still enforces payback, and an unknown control/field id still returns `UNKNOWN_PRODUCT`/`UNKNOWN_FIELD`.

## CRW-06 — Zero-pressure scout on a seamed field charges without a season disclosure (Low)

- **Stages:** 6, 7.
- **Evidence:** `wildlife.ts#recordWildlifeObservation` returns `recorded:false` only when the seam is absent and all values are zero (lines 796–803). For an already-seamed field out of crow season (e.g. day 320, where band = 0), `wildlifeObservation` returns all zeros, the record is appended and the full `scoutingCostCents(field.acres)` is charged (`tools/registry/wildlife.ts` lines 94–113) with no `outOfSeason`/`noSignal` reason or enabling tool.
- **Exact fix:** in `src/farmbench/tools/registry/wildlife.ts#scout_wildlife`, detect `WILDLIFE_IDS.every(id => values[id] === 0)` after computing `values`; for a seamed field return `code:'NO_WILDLIFE_OBSERVATION'` with no ledger post and data `{values, outOfSeason:true, enablingTool:'scout_wildlife'}` (or charge but add an explicit `outOfSeason` flag and `nextSeasonDay` advisory). Register the code if missing.
- **Positive regression:** seamed crow host field on day 320 → no charge, `NO_WILDLIFE_OBSERVATION`, `outOfSeason:true`.
- **Negative regression:** in-season host field with a nonzero draw → scouting charges once and appends the record as today.

## CRW-07 — Payback guard prices the 0.18 cap × exposure days instead of expected seasonal damage (Low)

- **Stages:** 3, 5.
- **Evidence:** `wildlife.ts#economicThresholdForSpecies` sets `maxYieldLossPct = min(0.18, 0.025 × 120)` = 0.18, and `wildlifeTreatmentDecision` uses `min(0.18, pressure × 0.025 × 120)` for preventable loss, so any observed pressure ≥ 0.06 saturates the cap and reports a constant 12,600¢/ac preventable loss. The live per-day path (`wildlifeFieldFactor`) instead accumulates `pressure × 0.025 × remaining` over vulnerable days and caps at 0.18, so the two agree only because the cap dominates for crow; the helper is not a true expected-loss threshold. The prompt's current notes name this as a remaining caveat.
- **Exact fix:** in `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` and `#wildlifeTreatmentDecision`, replace the `damagePerAnimalDay × exposureDays` proxy with the same seasonal integral used by `wildlifeFieldFactor` (sum of `round(U × seasonal,2)` over vulnerability days for a representative draw, or a published expected-pressure constant), then apply the cap once. Keep `economicThresholdPressure` as the single divisor authority.
- **Positive regression:** low crow pressure (e.g. 0.10) produces a preventable-loss figure near the true small expected loss and does not command netting.
- **Negative regression:** peak-season pressure (≈1.0) still saturates the cap, yields the 12,600¢/ac preventable loss and passes the default payback guard.

## CRW-08 — No paired careful-vs-control proof of crow economics (Medium, evidence)

- **Stage:** 8. **Evidence class:** historical (prior report WLD-C3) plus source-verified absence of a runtime result in this audit.
- **Evidence:** source shows the damage and cost are consequential, but no re-probed 365-day paired run compares NAV/cash for a crow-host field with and without netting. Generic reference profitability in `docs/reference/` cannot establish entity profitability (prompt scope guardrail).
- **Exact fix (proposal only; no test files modified during this audit):** add a paired fixed-seed regression under `tests/unit/engine/` that plants corn/sunflower, seeds a high crow pressure day, scouts, and compares (a) netting installed vs (b) no control through harvest: assert treated lot quality/bushels and NAV are higher and that the delta exceeds the 3,400¢/ac cost; negative case uses `deer_fence` (non-target for crow) and asserts no damage saved.
- **Positive regression:** target control raises treated lot value above control cost.
- **Negative regression:** non-target control leaves lot value unchanged; below-threshold pressure commands no purchase.

---

## Resolved since prior audit

Consulted as **historical** leads only; each item below was re-derived from current source.

1. **WLD-\*-09/05 (resolved):** `install_wildlife_control` declares the `advisoryOnly` boolean (`input-schema-fallbacks.ts` / `schemaWithExtraArgs`, tool line 140–146) and passes `requireEconomicPayback: input['advisoryOnly'] !== true` — i.e. `true` by default (tool line 160). Re-verified source-verified; **not re-reported as open**. The related ignored `enforcePayback` alias is separately CRW-05.
2. **WLD-\*-03/04 (resolved):** `economicThresholdForSpecies` is now the single authority (`wildlife.ts` lines 320–337, consumed by damage, status and observation), and `wildlifeTreatmentDecision` reports acre-scaled `preventableLossCents`/`netBenefitCents` (lines 387–400). Re-verified source-verified; **not re-reported as open**.
3. **WLD-\*-08 (resolved):** an all-zero scout on an unseamed field returns unchanged state with no charge (`wildlife.ts#recordWildlifeObservation` lines 796–803; tool lines 78–93). Re-verified source-verified; **not re-reported as open**. CRW-06 concerns the already-seamed case, which is a different path.
4. **Prior crow WLD-C1** (stale sighting reads hidden pressure with an exact factor) — **still open**, carried as CRW-01/CRW-02.
5. **Prior crow WLD-C2** (payback guard prices the cap) — **still open**, carried as CRW-07.
6. **Prior crow WLD-C3** (no careful-vs-control proof) — **still open** as an evidence gap, carried as CRW-08; this audit also did not re-probe runtime.
