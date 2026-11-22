# Findings and fixes — seasonal-predation farmer

Severity-ranked findings from a source-verified audit of the seasonal-predation operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, including dispatcher registration, nightly domain passes, the herd tick, event staging, observation and settlement. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...`/`EIO ... scandir` failures on many `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Seasonal risk bands are internal-only: `predationRisk`/`PREDATOR_PROFILES` have no observation or tool consumer, so the agent cannot see the band it is meant to exploit. | 1, 2, 5, 6 |
| F-02 | **Critical** | Fox-raid head-loss gate is unreachable from the public tool surface: no tool writes `herd.housing = 'range'`, so the wired `fox_raid` flag can never remove head. | 3, 4, 5 |
| F-03 | **High** | The opt-in predation seam is undiscoverable: no field in `HerdObservation`, `get_herd_status`, alerts or opportunities hints that `manage_predation action=register` exists. | 1, 2, 6 |
| F-04 | **High** | Hygiene/carcass → disease introduction is ~1%/season for the opening herd and has no attributable loss; the persona's hygiene edge is statistically invisible. | 3, 4, 5 |
| F-05 | Medium-High | Disposal economics are inverted and unsourced: `bury` adds disease risk, `compost` adds predation risk, all methods cost 0¢. | 2, 3, 4 |
| F-06 | Medium-High | Hygiene recency (`lastHygieneDay`) is write-only; no pre-threshold alert/deadline; predation injuries get no care alert. | 4, 5, 6 |
| F-07 | Medium-High | Predation alerts omit the `requires` lever and predation notices are unmapped by `noticeEnablingTool`, so findings are not actionable. | 3, 5, 6 |
| F-08 | Medium | Control efficacy decays with age only (`conditionPct` never decays); guard/hygiene costs are uncalibrated against avoided loss. | 2, 4, 7 |
| F-09 | **Critical** | No fixed seed is profitable, no predation driver/scenario exists, and guarding cannot move NAV enough to clear a floor. | 7 |
| F-10 | Info (works) | Nightly settlement, event-flag wiring, full tool schema, pristine RNG stream, invariants, 1460-tick clock and dual-basis scoring all verified working. | all |
| F-11 | Medium | Test coverage is documentation-only: a single tool-description assertion; no seeded integration test exercises the predation loop. | all |

---

## F-01 — Critical — seasonal risk bands are internal-only

- **Evidence:** `PREDATOR_PROFILES` (`src/farmbench/engine/predation.ts:24-58`) and `predationRisk` (`:208-249`) are referenced only inside `predation.ts` (the night caller at `:395`). A full caller trace finds no `predationRisk(...)` call in `src/farmbench/engine/observe.ts` or any tool. `predationAlerts` (`:490-535`) checks only bedding, pests and past kills. `HerdObservation` (`observe.ts:193-210`) and `AlertObservation` (`:296-305`) carry no risk/band field.
- **Effect:** the agent sees calendar `season` (`observe.ts:322-333`) and a *static* housing guide (`housing.ts:85-140`) but never "fox peaks near day 90 / current nightly kill probability 1.8%". Pre-positioning controls ahead of a peak — the stated edge — is impossible. [[lat.md/livestock-systems#Predation and barn hygiene]] reads as if the band were observable.
- **Fix:** add a predation view to `buildObservation` (alert assembly at `observe.ts:936-973`) populated by calling `predationRisk(seed, herd, clock)`: `dominantPredatorId`, `nightlyRiskPct`, per-predator `peakDay`/`spreadDays`/`daysToPeak`, plus controls with `effectivePct = controlEfficacy(...)·(1−reduction)`. Add a `get_predation_risk` read tool or a `predation` block to `HerdObservation` (`observe.ts:193-210`) and the `get_herd_status` mapper (`tools/registry/foundation.ts:212-260`), with `enablingTool:'manage_predation'`. Add a seeded assertion that `nightlyRiskPct` peaks near each profile's `peakDay`.

## F-02 — Critical — fox-raid head-loss gate is unreachable

- **Evidence:** `advanceHerdForTick` applies fox head loss only when `night && foxRaid && (species === 'layer' || 'broiler') && (herd.housing ?? 'confined') === 'range' && !predatorProofed` (`livestock-tick.ts:312-320`, `FOX_RAID_TAKE_SHARE = 0.03` at `housing-grazing.ts:220`). The `fox_raid` flag itself is correctly staged from catalog (`events.json` 6%/1 tick) and read in `createLivestockSystem` (`livestock.ts:316-320`, passed at `:449`). But no tool writes `herd.housing`: `move_herd` writes `herd.housingId` (`tools/registry/housing.ts:282-284`), the microclimate action writes `predatorProofed` (`tools/livestock/registry-livestock-husbandry.ts:1138-1165`), and the canonical/seed-varied openings omit `housing` (`engine/scenario.ts:113-126`, `state/opening-scenarios.ts:83-130`). `HerdState.housing` is `confined | range` with confined default (`state/herd-state.ts:158-161`).
- **Effect:** the event can only produce the `PREDATOR_PROOFED` notice (`:331-340`, itself gated on proofing); the 3%-of-herd head loss and `FOX_RAID` notice never occur in a public-tool run. `lat.md/events-markets#Events` and `lat.md/community-welfare#Housing and pasture` describe a live fox-raid trade-off that is not reachable.
- **Fix:** make `move_herd` write `herd.housing` from the target `HousingState.kind` (`freerange`/`pasture` → `'range'`, else `'confined'`) alongside `housingId`, or add an explicit `set_herd_housing` action in `manage_livestock`. Update the fallback schema if a new action/arg is added (`tools/input-schema-fallbacks.json`). Add an integration test: staged `fox_raid` + range layer herd reduces `head` by `ceil(head·0.03)` and posts `FOX_RAID`; proofed range herd posts `PREDATOR_PROOFED` and loses none.

## F-03 — High — opt-in seam is undiscoverable

- **Evidence:** canonical opening herd H-001 has no `predation` key (`scenario.ts:113-126`); `predationAlerts` skips herds without the seam (`predation.ts:503`); `registerPredation` (`:161-194`) is free; `manage_predation` has no state availability predicate (`tools/registry/predation.ts:20-127`); `visibleProfitOpportunities` has no `manage_predation` entry (`engine/profit-opportunities.ts`); `HerdObservation`/`get_herd_status` expose no `registered` or hygiene field.
- **Effect:** an agent that does not already know the exact tool and action string never opts in, receives no predation alerts, and cannot learn that a protected-herd tech tree exists. The tool's presence alone is the only hint.
- **Fix:** add a `registered:boolean`, `beddingConditionPct`, `pestCount` and `controls` view to `HerdObservation`/`get_herd_status`; publish a discovery opportunity/tool hint naming `manage_predation action=register` when a herd lacks the seam; keep the tool advertised but gate the hint on state so it is not noise. Include the five valid `controlId` values and the `trap` permit rule in the hint (already in the tool description at `tools/registry/predation.ts:29-32`).

## F-04 — High — hygiene → disease link is negligible

- **Evidence:** `predationIntroductionMultiplier` (`predation.ts:476-487`) is correctly passed to `advanceHerdDisease` (`livestock-tick.ts:496`) and multiplies `annualRisk` (`livestock-disease.ts:64-65`), but `annualRisk = 0.02 · housingRisk · (0.5+density) · (1−vax) · max(1,mult)` with `densityRatio = 60/1500 = 0.04` (`HERD_HOUSING_CAPS.layer = 1500`, `livestock-constants.ts:7-8`) gives ≈0.0108/year, rising to ≈0.015 at the multiplier's ≈1.35 maximum. `dailyRisk = 1 − (1−annualRisk)^(1/365)` (`:66`). [[lat.md/livestock-systems#Disease and health]]
- **Effect:** in a single 365-day season, almost no seed will differ because of hygiene; the hygiene→disease→loss chain cannot be observed, attributed, or rewarded.
- **Fix:** raise the 0.02 base or make the multiplier materially bounded (e.g. map hygiene/pests to a 1–3× band) so the opening herd sees a visible annual risk swing; publish `annualRisk`/`dailyRisk` and the multiplier in `get_herd_status` before Night; add a seeded pair of runs (hygiene-current vs neglected) asserting different expected infection counts.

## F-05 — Medium-High — disposal economics inverted and unsourced

- **Evidence:** `predationRisk` multiplies kill probability by `1.1` only for `compost` (`predation.ts:244`); `predationIntroductionMultiplier` adds `+0.1` only for `bury` (`:481`); `chooseDisposalMethod` (`:303-319`) validates `render|compost|bury` but returns `costCents:0` for all three. No source register entry or notice explains either term.
- **Effect:** burying a carcass *increases* modeled disease risk relative to rendering, and composting *increases* predation risk, with no price and no disclosure. The agent's disposal choice cannot be optimized rationally. [[lat.md/catalog-domains#Registers and realism data]]
- **Fix:** correct the direction (burial/rendering should not add disease risk above leaving carcasses), move both effects into a sourced disposal table with provisional flags, price each method (e.g. rendering/haul fee vs compost labor), and echo the chosen method's risk/cost in `manage_predation status` and `buildObservation`.

## F-06 — Medium-High — hygiene recency write-only; injuries unactioned

- **Evidence:** `lastHygieneDay` is assigned at `predation.ts:352` and has zero readers in `src/` (full symbol search). `predationAlerts` only fires after bedding `<60` or pests `>=5` (`:504-523`), i.e. ~20 nights of decay at `1.5`/night from 90 (`:377-382`). A predation injury only does `healthPct − 5` (`:451`) with no alert or work order.
- **Effect:** no "hygiene due" deadline, no way to judge recency, and the first warning arrives after hygiene is already poor; injured herds get no suggested care action.
- **Fix:** read `lastHygieneDay` in `predationAlerts` and `buildObservation` to publish `hygieneOverdueDays` and add a state-backed deadline; add an injury alert with `enablingTool:'manage_livestock'` (vet/care action). Add a regression test that a hygiene round refreshes `lastHygieneDay` and clears the overdue alert.

## F-07 — Medium-High — alerts and notices are not actionable

- **Evidence:** `AlertObservation.requires?: string` is documented as "Reduction or lever that resolves this alert" (`observe.ts:296-305`), but `predationAlerts` objects contain only `id`, `kind`, `message`, `severity` (`predation.ts:490-531`). Work-order alerts, by contrast, name `activate_work_order` (`observe.ts:903-917`). `noticeEnablingTool` maps five unrelated codes and falls through for `PREDATION_EVENT`, `FOX_RAID`, `PREDATOR_PROOFED`, `HERD_INFECTION` (`observe.ts:2165-2178`).
- **Effect:** after a loss the agent sees *what* happened but not *which tool* prevents the next one — the loop breaks between observation and action.
- **Fix:** set `requires` on every predation alert to an exact tool/action string (`manage_predation action=hygiene`, `manage_predation action=install controlId=electric_fence`, `manage_livestock microclimate predatorProofed=true`); extend `noticeEnablingTool` with the four predation codes; include `enablingTool` in the proposed `predation` observation block.

## F-08 — Medium — control decay and cost calibration

- **Evidence:** `controlEfficacy` (`:193-206`) reads `control.conditionPct/100` but no night pass mutates `conditionPct`; only `age/730` is applied with floor `0.3` (`:200-205`). `PREDATOR_CONTROLS.costCents` (`:63-95`) totals 103,000¢ for a three-control stack; `BARN_HYGIENE_COST_CENTS = 1,200` (`:107`) plus care costs; opening herd value is 48,000¢/60 head (`scenario.ts:113-126`).
- **Effect:** efficacy declines only with the calendar, no maintenance decision exists, and guard spend plausibly exceeds the value of the ~1–3 head a year it saves.
- **Fix:** decay `conditionPct` nightly for installed controls and add a paid `maintain` action that restores it; publish each control's live efficacy; recalibrate costs/efficacies against head-and-egg value with a seeded guarded-vs-unguarded NAV counterfactual.

## F-09 — Critical — no profitable seed, no predation scenario

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitCents` −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, `harvestedCropLots:1`; `README.md:3-7`; [[lat.md/validity-evidence#Baselines]] (no profitability floor; fixed-cost/yield calibration open). `runner/scripted.ts`, `runner/lifecycle-drivers.ts:61-160` and `runner/scenario-library.ts` contain no predation call/driver/scenario.
- **Effect:** even a perfectly played protected-herd season cannot be shown to beat a naive planter or clear a publishable floor; the benchmark does not reward the persona's edge.
- **Fix:** add a `predation_response` lifecycle driver/scenario publishing a seeded score band with a naive control arm; assert guarded NAV > unguarded NAV on seed 1 after F-01–F-08; recalibrate fixed draw/rent/yield or guard economics and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]]).

## F-10 — Info (verified working, no fix required)

- `manage_predation` registration and full fallback schema (`tools/registry/predation.ts:20-127`; `input-schema-fallbacks.json`, `tools.manage_predation`; `tools/registry.ts:160`).
- `registerPredation`, `installPredatorControl`, `chooseDisposalMethod`, `checkBarnHygiene` all mutate state and post balanced ledger entries (`predation.ts:161-194,252-301,303-319,321-355`).
- `advancePredationNight` runs every Night via `runNightDomainPasses` in both labour and owner-only paths (`labor-system.ts:552,598,943`), settling real head/health/movement-ledger loss and notices (`predation.ts:362-468`).
- `predationIntroductionMultiplier` is wired into `advanceHerdDisease` (`livestock-tick.ts:486-499`; `livestock-disease.ts:64-65`), and `predationAlerts` is wired into `buildObservation` (`observe.ts:960`).
- `fox_raid`/`wildlife`/`livestock_disease` flags are correctly staged from catalog and read in `createLivestockSystem` (`events.ts:84-143`; `livestock.ts:311-325`); the `wildlife` 0.9 egg multiplier works (`livestock-tick.ts:858-872`). Flag *effects* are partly unreachable (F-02), but the wiring is real.
- Dedicated `'predation'` RNG stream (`core/rng.ts:80`), `assertPredationState` caps/vocabulary check (`state/invariants-livestock.ts:179-205`), 1460-tick clock, and dual-basis scoring (`scoring.ts#scoreFarmRun`).

## F-11 — Medium — test coverage is documentation-only

- **Evidence:** the only predation-related test found is `tests/unit/agent-readiness-v2-crossfile.test.ts:426-439`, which asserts that `findTool('manage_predation')?.description` lists the five control ids and `permit:true`. No seeded test asserts nightly kills, control efficacy, hygiene reset, the disease multiplier, or the fox-raid head gate.
- **Effect:** the wiring verified in F-10 is unprotected against regressions, and the gaps in F-01–F-09 are not caught by CI.
- **Fix:** add `tests/unit/engine/predation.test.ts` and an integration test through `createRun → createSession → invokeTool` on `--seed 1`: register → install → hygiene → advance several Night ticks; assert control spend posts to the ledger, bedding/pest counters reset and re-decay, `predationRisk` falls after installing controls, a `fox_raid` event on a range herd removes head, and the risk/hygiene fields reach `buildObservation`.

## Recommended fix order

1. **F-01, F-02** — make the seasonal band perceivable and the fox head-loss gate reachable. Without a visible risk signal and a reachable range/fox path, the persona has no strategy to play.
2. **F-03, F-07** — make the seam discoverable and every alert/notice carry an enabling tool, so the agent can find `manage_predation` and act on each signal.
3. **F-04, F-05** — recalibrate hygiene→disease and correct/disclose the disposal mapping, so hygiene and disposal choices produce attributable, rational outcomes.
4. **F-06, F-08** — turn `lastHygieneDay` into a real deadline and control decay/maintenance into a visible decision; align costs with avoided losses.
5. **F-11, F-09** — lock the loop with seeded integration/counterfactual tests, then add a `predation_response` driver, rebalance economics and enforce a profitability floor. F-09 depends on external economic data/product decisions and should land last.
