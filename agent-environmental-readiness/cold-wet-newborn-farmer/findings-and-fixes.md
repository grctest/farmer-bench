# Findings and fixes — cold-wet-newborn farmer

Severity-ranked findings from a source-verified audit of the cold-wet neonatal-protection loop. Every section-4 symbol was opened in source and its callers traced through `src/`, the tool registry/dispatcher, the Night tick, and the committed reference artifact. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `Input/output error` / `CouldntReadCurrentDirectory` failures on many `src/**` reads and on every available `bun` binary; no live model provider was used. Profit findings rest on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Cold-wet and creep assessments are gated on the agent having declared the management handle; unmanaged newborn herds suffer no losses. Neglect is safer than engagement. | 1–3, 5–7 |
| F-02 | **High** | No exposure/protection observability: `HerdObservation` and `get_herd_status` hide shelter/brooder/creep/newborn/exposure; no pre-loss alert and no enabling tool on discipline notices. | 1, 2, 6 |
| F-03 | **High** | `newbornLossShare` is applied to total `herd.head`, not newborn head; no per-cohort newborn state, so losses are mis-scaled. | 2, 6, 7 |
| F-04 | **High** | `assessCreepZone(false, 10)` is called with hardcoded arguments; `CREEP_OK` is unreachable and the loss is a constant 3 head on an inverted gate. | 5–7 |
| F-05 | Medium-High | Brooder temperature is a declared constant compared against a hidden age curve; no physical drift/measurement, narrow species gate. | 4 |
| F-06 | Medium-High | Public `manage_livestock` description and fallback schemas omit the microclimate/shelter actions and brooder/creep/shelter args; the agent must guess them. | 1, 4, 5 |
| F-07 | Medium | Condition divergence is real but indirect/coarse (weight-based 1–5 BCS, Night-only history); no neonatal loss reconciliation is persisted or auditable. | 6 |
| F-08 | **Critical** | No fixed seed is profitable; no cold-wet driver, scenario or protection-vs-neglect counterfactual; protection cannot be shown to move NAV. | 7 |
| F-09 | Info (works) | The three section-4 assessments, `herdDiscipline`, the nightly tick, BCS, and the microclimate/shelter/bedding tools are genuinely wired and settle real state. | all |

---

## F-01 — Critical — protection is opt-in and inverted; neglect is the safe choice

- **Evidence:** `herdDiscipline` returns a `quiet` bundle for any herd without a management seam (`if (!herdUnderManagement(herd)) return quiet;`, `src/farmbench/engine/livestock-husbandry.ts:121`; `herdUnderManagement` at `:37-59`). The cold-wet block is additionally gated on `if (herd.shelterKind !== undefined)` (`:292`); the creep block requires `herd.creepZoneWarmed === false` (`:238-239`). An unset `shelterKind` therefore means **no cold-wet evaluation and no neonatal loss**, while declaring `shelterKind:'open'` (priced at `registry-livestock-followups.ts:811-814,832`) switches losses on. Writing `creepZoneWarmed:false` (cost $20, `registry-livestock-husbandry.ts:1135-1136`) both charges the agent and applies a 3-head loss, whereas leaving it `undefined` charges nothing and loses nothing.
- **Effect:** a neglectful agent avoids the entire mechanic; an agent that takes the obvious "record the exposure" action is punished. This contradicts [[lat.md/livestock#Herds]] and the persona's premise that cold/wet weather decides newborn survival.
- **Fix:** in `herdDiscipline`, run the cold-wet block for every herd whose `daysSinceBirth !== undefined && ≤ 7`, defaulting an unset `shelterKind` to `'open'` and an absent bedding stamp to damp; run the creep block for every calved swine herd, defaulting unset warmth to `false`. Preserve legacy-identical behaviour only for herds with **no** newborns, so standard hashes of non-neonate runs are unchanged ([[lat.md/architecture#Rulesets and comparability]]). Add seeded tests asserting an unmanaged exposed herd loses head while an unmanaged non-newborn herd is bit-identical.

## F-02 — High — exposure and protection are invisible before losses land

- **Evidence:** `HerdObservation` (`src/farmbench/engine/observe.ts:193-210`, built at `:708-725`) contains only id/species/head/feed/health/water/productUnits/avgWeight/lactation/breeding/calvingDue — none of `shelterKind`, `brooderTempC`, `creepZoneWarmed`, `daysSinceBirth`, newborn head, `beddingDry` or cold-wet exposure. `get_herd_status` readouts (`src/farmbench/tools/registry/foundation.ts:71-76`, data at `:235-260`) expose `care`/`bcsTrend`/housing but omit all micro-environment handles. `buildObservation` has no cold-wet/newborn alert source, and `noticeEnablingTool` (`observe.ts:2165-2179`) has no `HUSBANDRY_DISCIPLINE` case; discipline notices are emitted only at Night (`src/farmbench/engine/livestock-tick.ts:369-380`) with code `HUSBANDRY_DISCIPLINE` (`:376`).
- **Effect:** the agent cannot answer "exposure vs protection" in any interactive phase, cannot verify a shelter/brooder/creep write took effect, and cannot connect next-day notices to an action.
- **Fix:** add `shelterKind`, `brooderTempC`, `creepZoneWarmed`, `newbornHead`, `daysSinceBirth`, `beddingDry`, `coldWetExposure` and `coldWetRisk` to `HerdObservation` and to `herdStatus`; add a `newborn_exposure` alert in `buildObservation` (with `enablingTool:'manage_livestock'` and a `husbandry_task` hint) and add a `HUSBANDRY_DISCIPLINE` case to `noticeEnablingTool`. See [[lat.md/tools#Observations]].

## F-03 — High — newborn loss share applied to the whole herd

- **Evidence:** `livestock-husbandry.ts:317-321` computes `headLost += Math.max(1, Math.ceil(herd.head * coldWet.newbornLossShare))`. `newborn` is a boolean herd flag (`daysSinceBirth !== undefined && ≤ 7`, `:304-305`); there is no newborn/cohort head field in `state/herd-state.ts` or `phenology`-style stand state. `newbornLossShare` itself is `min(0.3, exposure*0.3)` (`livestock-ration.ts:978-980`).
- **Effect:** a mixed-age herd is treated as entirely newborn once any birth is recorded; losses can exceed the number of newborns present. The exposure curve cannot be calibrated against a meaningful denominator.
- **Fix:** add `newbornHead`/`newbornCohort` to the herd state on `parturition`/`advanceHerdGestation` (the litter size already exists at `registry-livestock-husbandry.ts:1380-1383`), decay it with `daysSinceBirth`, and change `:317-321` to `Math.min(newbornHead, Math.ceil(newbornHead * coldWet.newbornLossShare))`. Validate with `state/invariants-livestock.ts` and assert `newbornHead ≤ head`.

## F-04 — High — creep assessment hardcoded; protective branch unreachable

- **Evidence:** `assessCreepZone(false, 10)` at `livestock-husbandry.ts:240`. The `pigletsBorn` parameter of `assessCreepZone` (`livestock-ration.ts:564-580`) is never fed real litter data, so `pigletLossHead = ceil(10 × 0.25) = 3` (`:577`) is a constant. The call site is inside `if (herd.creepZoneWarmed === false)` (`:239`), so the `CREEP_OK` branch (`:568-573`) has **no production caller** — confirmed by a tree-wide search showing the only callers of `assessCreepZone`/`assessBrooder`/`assessColdWetNewborn` are `livestock-husbandry.ts:230,240,306`.
- **Effect:** creep "protection" is a priced boolean whose benefit is produced by *not* calling the helper; the helper itself is effectively dead for its OK outcome and uncalibrated for its CHILLED outcome.
- **Fix:** replace with one call `assessCreepZone(herd.creepZoneWarmed === true, newbornHead)` on every calved swine night, using the real litter head from F-03; persist the returned `pigletLossHead` and `code`; delete the hardcoded `10`. Add a test that a warmed zone retains more piglets than an unwarmed zone at the same litter size and seed.

## F-05 — Medium-High — brooder is a declared constant with a hidden age curve

- **Evidence:** `assessBrooder` (`livestock-ration.ts:526-554`) compares `herd.brooderTempC` to `targetC = max(24, 33 − floor(age/7)×3)` (`:531`); the target and current assessment are not exposed by any read tool. `microclimateLivestock` (`registry-livestock-husbandry.ts:1100-1104,1131-1165`) simply writes the number; no heater/fuel/ambient coupling exists. The call is restricted to `broiler`/`layer` (`livestock-husbandry.ts:227-229`). A static 30–33 °C setting eventually exceeds `target+4` as age grows and flips to `BROODER_HOT` (`:540-547`), silently adding 0.8% mortality.
- **Effect:** "deploying a brooder" is paying $30 to assert a number; the agent cannot see the target or verify protection, and a correct-looking one-time setting degrades.
- **Fix:** model brooder temperature as drifting toward `weatherForRunDay().tMinC` and raised by a priced heat action; clamp the age-target curve; expose target/current/code through `get_herd_status` and a no-arg `microclimate` status read (currently rejected at `registry-livestock-husbandry.ts:1107-1120`); widen the species gate to all neonate-bearing poultry. Add a cold-day seeded test comparing heated vs unheated losses.

## F-06 — Medium-High — microclimate actions and arguments are undiscoverable

- **Evidence:** `manage_livestock`'s description (`src/farmbench/tools/livestock/livestock.ts:17`) lists feed/water/collect/treat/etc. but omits the `microclimate` (registered at `registry-livestock-husbandry.ts:1434`), `shelter` (`registry-livestock-followups.ts:1061`) and `parturition` (`:1427`) actions. Provider-facing fallback schemas are built from `fallbackArgKeysFor` = per-tool keys ∪ `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/registry.ts:234-247`; `src/farmbench/tools/input-schema-fallbacks.ts:115-247`) and omit `brooderTempC`/`creepZoneWarmed`/`shelterKind` from the livestock tools, although `ALL_TOOL_ARG_KEYS` contains them. Dispatch validation is permissive (`registry.ts:214-231`; `src/farmbench/runner/tool-validation.ts:39-60`), so correctly named arguments pass — the agent must simply guess them.
- **Effect:** a pure tool-caller cannot discover the young-stock protection surface from the advertised descriptions/schemas, even though the handlers exist.
- **Fix:** add the three actions to `manage_livestock`'s description; add `brooderTempC`/`brooder_temp_c`, `creepZoneWarmed`/`creep_zone_warmed`, `shelterKind`/`kind` to the per-tool key entries in `input-schema-fallbacks.json` (or to `COMMON_TOOL_ARG_KEYS`); consider dedicated `manage_microclimate`/`set_shelter` tools with typed schemas and required-argument alternatives in `REQUIRED_TOOL_ARGS` (`registry.ts:249+`). See [[lat.md/tool-domains#Schema fallbacks]].

## F-07 — Medium — condition divergence and loss accounting are coarse

- **Evidence:** `bodyConditionScore` (`src/farmbench/engine/livestock-depth.ts:9-16`) is a weight ratio quantised to 1–5; cold-wet reaches it indirectly through `gainMultiplier`/`healthPenalty` → `avgWeightKg`/`healthPct` (`src/farmbench/engine/livestock-tick.ts:889-917`) and `conditionScoreHistory` appends at Night only (`:981-990`). `bcsTrend` is readable (`foundation.ts:249`), but no `headLost`/`newbornLossShare`/`creepLossHead` breakdown is persisted anywhere; only free-text notices survive (`livestock-tick.ts:369-380`).
- **Effect:** protected vs unprotected herds diverge in condition and head, but the agent cannot attribute the difference to neonatal protection or audit that protection paid.
- **Fix:** persist a bounded per-herd `neonatalLossBreakdown` on settlement and echo it in `get_herd_status`/`buildObservation` with enabling tools; add a dedicated newborn-condition readout (or cohort-level BCS under realism) so the protection effect is isolatable. Add a property test over cold/wet seeds comparing retained head and BCS trajectories.

## F-08 — Critical — no profitability or counterfactual evidence for the strategy

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed costs/yields need calibration and no profitability floor is enforced. `LifecycleDriverId`/`LIFECYCLE_DRIVERS`/`DRIVER_BANDS` (`src/farmbench/runner/lifecycle-drivers.ts:33-48,59+,197+`) have no cold-wet/newborn driver; the environmental-prompt family is "deliberately not yet run" ([[lat.md/agent-readiness#Environmental-effect prompts]]).
- **Effect:** even perfectly executed neonatal protection cannot be shown to beat neglect or lift NAV above the ~$49k–$56k fixed-cost hole.
- **Fix:** after F-01–F-04, add a `cold_wet_newborn_response` scenario/driver with a published band and a protected-vs-neglect counterfactual asserting higher retained head and terminal NAV in the protected arm on seed 1; rebalance fixed draw/rent/yields or enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates; add NAV reconciliation lines for neonatal losses.

## F-09 — Info (verified working, no fix required)

- `assessColdWetNewborn` (`livestock-ration.ts:930-985`) is called with real seeded weather/shelter/bedding/newborn inputs (`livestock-husbandry.ts:306-312`); its head loss, health penalty, mortality, gain and yield multipliers are settled at Night (`livestock-tick.ts:366-368,364-365,803-819,857-899,905-917`). It is not dead code.
- `assessBrooder` and `assessCreepZone` are also wired (`livestock-husbandry.ts:230,240`) and their outcomes settle real head/health/mortality (caveats F-04/F-05).
- `herdDiscipline` (`livestock-husbandry.ts:98-359`) and its consumers in `advanceHerdForTick` (`livestock-tick.ts:341-368,714-722,803-917,983-990`) are live; `bodyConditionScore` (`livestock-depth.ts:9-16`) is used at `livestock-tick.ts:717`, not dead.
- Tools reach real state: `manage_livestock action=microclimate` (`registry-livestock-husbandry.ts:1090-1188`), `action=shelter` (`registry-livestock-followups.ts:783-848`), `action=parturition` (`:1427`, `daysSinceBirth:0` at `:1389`), and `husbandry_task task=bedding` (`registry/animal-care.ts:195-252` → `care.ts:269-303`).
- Weather produces genuinely cold/wet days (`weather.ts:72-89,103-148`), so the assessment has real conditions to detect.
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring (`scoring.ts#scoreFarmRun`) are intact; [[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]].

## Recommended fix order

1. **F-01, F-03, F-04** — make losses unavoidable for newborn herds, scale them to newborn head, and replace the hardcoded creep call. Without these the loop does not represent the persona's strategy at all.
2. **F-02, F-06** — expose exposure/protection state and the enabling tools/arguments so an agent can perceive and act before Night; this is what makes the loop *agentic* rather than merely engine-visible.
3. **F-05** — give brooders physical drift, a visible target, and a status read so protection is verifiable.
4. **F-07** — persist and publish a neonatal-loss reconciliation and a dedicated condition signal so protection can be audited.
5. **F-08** — add the seeded cold-wet scenario/counterfactual and rebalance economics or enforce a profitability floor; only then claim the strategy pays on seed 1.
