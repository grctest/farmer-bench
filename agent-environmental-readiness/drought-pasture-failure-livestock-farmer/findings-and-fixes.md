# Findings and fixes — drought-pasture-failure livestock farmer

Severity-ranked findings from a source-verified audit of the declared-drought / pasture-failure operational loop. Every section-4 symbol was opened in real source and its callers traced across `src/`, the tool registry, the night passes and the simulation systems. The environment injects OS-level `EIO` failures on many `src/**` reads and on every Bun invocation (`EIO reading "/workspace/farmer-bench/src/farmbench/..."`), so all 368 source files were captured through a retry-caching read path and analysed from that snapshot; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Declared drought never withers pasture: the only livestock effect of the event flag is the water-demand multiplier; both regrowth helpers read raw rain and a static calendar season. | 4, 5 |
| F-02 | **Critical** | All field pasture/grazing paths are unreachable: `field.pastureAcres` has no writer in code or catalog, so nightly regrowth, grazing debit and stocking mortality never execute. | 4, 5 |
| F-03 | **High** | `claim_disaster_aid` is caller-trusted: event id, loss day, acres and document IDs come from tool args with no state-backed verification. | 6, 7 |
| F-04 | **High** | Water can be refilled for free (`manage_livestock action=water` posts no ledger entry), so the 1.5× drought water penalty has no economic bite. | 3, 5, 7 |
| F-05 | High | Mortality is split-brain: live path is inline in `updateLivestock`; documented `dailyMortality` is called only by a self-declared superseded stub. | 5 |
| F-06 | Medium-High | Orientation is drought-blind: no effective water demand or cover days in `buildObservation`; the depth tool's `waterDaysRemaining` uses base (non-×1.5) demand; aid opportunity over-broad and easy to crowd out. | 1, 3, 5, 6 |
| F-07 | Medium-High | Disaster-aid payout can roll past the 365-day horizon (`reportedDay + 45` normalised to next `yearIndex`), leaving a receivable that never cashes. | 6, 7 |
| F-08 | Medium | Drought is rare (12% annual) and short (7 days); no drought driver/persona/scenario exists, so the strategy is not fixed-seed benchmarkable. | 2, 7 |
| F-09 | Medium | Aid is entirely agent-initiated, document requirements live in the tool layer, and the opportunity label "some pay $0" contradicts non-zero published pools. | 6 |
| F-10 | Info (works) | Drought flag wired into herd system; event rolling/registration; 1.5× water debit; real feed/water shortfall mortality; aid tool registered with full fallback schema and real ledger + scheduled cash settlement; 1460-tick clock; dual-basis scoring. | all |

---

## F-01 — Critical — declared drought never withers pasture

- **Evidence:** `createLivestockSystem` computes `drought` (`src/farmbench/engine/livestock.ts:306-310`) and passes it into the tick context (`:450`), but `advanceHerdForTick` uses it only at `src/farmbench/engine/livestock-tick.ts:801-802` for `waterLPerHead`. A full-tree search shows the drought flag's only livestock consumer is that line. Nightly regrowth calls `pastureGrowthKgHa(runWx.precipMm, field.soil.nitrogenKgHa, stage)` (`livestock.ts:365-381`) with weather from `weatherForRunDay` (`livestock.ts:333-339`), not the drought-modified ET path (`agronomy.ts:521-523,585,695-696,741,843`). `paddockGrowthKgHa` (`src/farmbench/engine/grazing.ts:143-162`) derives regrowth solely from `rainMm`/`nitrogenKgHa` and is gated by the static calendar `isPastureGrowingSeason` (`grazing.ts:125-137,158`). `droughtSeverityForState` exists for irrigation (`src/farmbench/engine/water-rights.ts:244-245,805`) but is not consulted by any pasture path.
- **Effect:** the persona's "declared drought withers pasture and shrinks feed supply" mechanic does not exist. Water demand rises but forage supply does not fall; a drought-prepared herd has no feed-side decision to make.
- **Fix:** introduce a `droughtForageFactor` in `grazing.ts`/`disaster-aid.ts` exported from the event flag, and pass it into both `pastureGrowthKgHa` (`housing-grazing.ts:56-72`) and `paddockGrowthKgHa` (`grazing.ts:143-162`) so regrowth is zeroed or scaled while a drought is active. In `livestock.ts:372-376`, pass drought-adjusted rain (or the factor) rather than raw `runWx.precipMm`. Add a seeded integration test asserting `forageKgHa` is lower after seven drought ticks than in a control run with identical weather.

## F-02 — Critical — field pasture/grazing paths are unreachable

- **Evidence:** `field.pastureAcres` is declared optional at `src/farmbench/engine/state/field-state.ts:81`; a full `src/**` search finds only reads — `livestock.ts:366`, `livestock-tick.ts:546,552,565,572-573,579,586` — and no writer in code or any catalog JSON. Consequently: the regrowth branch `livestock.ts:365-381` is skipped; the grazing-selection/debit block `livestock-tick.ts:539-570` finds no field; `pastureAcres` reduces to 0 so `grazingDensity`, `grazingPenalty` and `grazingMortality` are always 0 (`livestock-tick.ts:572-597`). `src/farmbench/engine/housing-grazing.ts:2-7` carries an audit banner calling these helpers unused, but that banner is stale for the three stocking helpers actually imported at `livestock-tick.ts:31-39`.
- **Effect:** even after F-01 is fixed, drought cannot wither a pasture that the simulation never models. Grazing feed exists only through the optional cover-crop seam (`src/farmbench/engine/intercropping.ts:221-344`), which is a crop enterprise outside the persona's scope. The banner misleads maintainers about what is wired.
- **Fix:** make `pastureAcres` a real opened field attribute (opening scenario / catalog parcel / a pasture-assignment tool such as `lease_pasture`), seed `forageKgHa` with it, and add tests that `createLivestockSystem` grows `forageKgHa` and `advanceHerdForTick` debits it across Night ticks. Update or delete the `housing-grazing.ts:2-7` banner when the paths are live.

## F-03 — High — disaster aid is caller-trusted

- **Evidence:** `claim_disaster_aid` reads `kind`, `eventId`, `lossDay`, `reportedDay`, `acres` and `filedDocuments` directly from `args` (`src/farmbench/tools/registry/disaster-aid.ts:37-54`). `evaluateDisasterAid` checks only that `filedDocuments` entries are in `DISASTER_AID_DOCUMENT_IDS` and that the caller's required ids are present in the caller's array (`src/farmbench/engine/disaster-aid.ts:126-141`); acres are bounded only by total farm acres (`registry/disaster-aid.ts:71-74`). There is no link to filed documents, an acreage report or a measured loss.
- **Effect:** an agent can book a `gov_payments`/`receivables` receivable by asserting the right strings, without a real disaster loss. The "compliance" barrier to aid is fake.
- **Fix:** add a state-backed document seam (or reuse `programsState`/`record-state`) and validate that each required document id was actually filed for the claim year. Derive `acres` from a filed acreage report and `lossDay` from an event/loss record rather than caller input; if callers must still supply them, treat them as hints and cross-check. Add a rejection code for unverified documents.

## F-04 — High — free water refills nullify the drought penalty

- **Evidence:** the `quantityL` branch of `manage_livestock action=water` adds `quantityL` to `herd.waterReserveL` (`src/farmbench/tools/livestock/registry-livestock.ts:1107-1126`), records a care task (`:1167`) and returns `OK` (`:1168-1176`) with no `postLedgerEntry` and no capacity check. Contrast the `repair`/`thaw` branches in the same handler, which do post ledger entries (`:1022-1034,1076-1087`).
- **Effect:** the 1.5× drought demand (`livestock-tick.ts:802`) is economically free to satisfy, so a drought-prepared and a neglectful herd have nearly identical cash/NAV outcomes except for transient care bookkeeping.
- **Fix:** post a balanced utilities/feed debit for delivered water, gate quantity by installed wells/pumps and `wellCapacityMm(..., droughtSeverityForState(state))` (`water-rights.ts:232-245,805`), and add a per-phase refill cap. Test that a drought season with no refill incurs higher mortality and lower NAV than one that pays for water.

## F-05 — High — mortality math is split-brain

- **Evidence:** `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:188-263`) is called only by `mortalityCheck` (`src/farmbench/engine/livestock.ts:140-150`), and `src/farmbench/engine/livestock-tick.ts:2-5` labels `mortalityCheck`/`updateLivestockExtended` "superseded stubs (the live tick uses updateLivestock)". The live shortfall mortality is inline in `updateLivestock` at `livestock.ts:226-237` with coefficients 0.02 (feed) / 0.035 (water); `dailyMortality` uses the same coefficients (`livestock-reserves.ts:207-214`) plus many additional ones but is never reached in a season. [[lat.md/nutrient-herd-detail#Reserves and mortality]] documents the helper as live.
- **Effect:** docs and physics diverge; any test or agent reasoning based on `dailyMortality` (condition, thermal, disease, age, colostrum causes) does not describe the run.
- **Fix:** make `updateLivestock` call `dailyMortality` with the live sufficiency/condition/stress inputs and use its `headLost`, or delete the unused helper/stub and rewrite `nutrient-herd-detail.md#Reserves and mortality` to name `updateLivestock`. Add a unit assertion that the documented helper and the live path agree for a fixed input.

## F-06 — Medium-High — orientation lacks drought demand and cover signals

- **Evidence:** `buildObservation` projects raw `feedReserveKg`/`waterReserveL` (`src/farmbench/engine/observe.ts:708-729`) and fires a herd-care alert only at `<= 0` (`:813-822`); no drought flag, effective demand, cover days or aid enabling tool appears in the observation alert assembly (`:885-973`). `manage_livestock_depth action=reserves` computes cover via `reserveQualityReport` but passes `dailyWaterL: animal?.daily_water_l_per_head` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:166-175`), i.e. the base rate, not the ×1.5 from `livestock-tick.ts:802`. `risk_disaster_aid` is gated on any event (`profit-opportunities.ts:394-395`) and scored 25 (`profit-opportunities.ts:510-514`), below the eight-item observation cut (`observe.ts:44-45,1215`). [[lat.md/tools#Observations]]
- **Effect:** the agent cannot perceive the drought's cost until animals are already dying, may over-trust its water-cover readout, and may never see the aid enabling tool.
- **Fix:** export a single `droughtWaterDemandMultiplier` constant, use it in `livestock-tick.ts:802`, `registry-livestock-depth.ts:172` and a new herd-observation field; add `waterDaysRemainingEffective` plus alert thresholds (e.g. < 3 days) with `enablingTool: 'manage_livestock'` and `enablingTool: 'claim_disaster_aid'`. Restrict `risk_disaster_aid` to active `FORAGE_DISASTER_EVENTS` events and boost relevance during one.

## F-07 — Medium-High — aid payout can miss the scored year

- **Evidence:** `DISASTER_AID_LAG_DAYS = 45` and `dueDay = reportedDay + 45` (`src/farmbench/engine/disaster-aid.ts:47-48,173`). The handler normalises `dueYearIndex = yearIndex + floor((decision.dueDay-1)/365)` (`src/farmbench/tools/registry/disaster-aid.ts:118-120`), so a claim reported after crop-year day 320 settles in the next year. `grantReceiptsNight` only matches items with `dueYearIndex === clock.yearIndex && dueDay === clock.day` (`src/farmbench/engine/finance/transfers-night.ts:157-164`).
- **Effect:** a late-drought claim books a receivable that lifts NAV (subject to haircut) but never converts to cash before scoring, so the payout timing cannot be used as a survival bridge within the season.
- **Fix:** clamp `dueDay` into the current crop year (e.g. `min(reportedDay+45, 365)`) or provide a same-year partial advance; add an invariant/test that every `grant_payment` scheduled during a one-year run has `dueYearIndex === 0` and is settled by the final tick.

## F-08 — Medium — drought is rare, short and unbenchmarked

- **Evidence:** `src/farmbench/catalog/data/events/events.json` gives `drought` `annual_probability: 0.12` and `duration_ticks: 28` (7 days). `src/farmbench/runner/lifecycle-drivers.ts` and `src/farmbench/runner/personas.ts` contain zero drought mentions; `docs/reference/scripted-year-baseline.json` is a crop-only script. [[lat.md/runner-scripts#Lifecycle drivers]]
- **Effect:** a fixed seed usually has no declared drought at all, and when it does the event is too short to exercise a 30-day notice + 45-day payment workflow. There is no published band that rewards drought preparation.
- **Fix:** add a `drought_response` lifecycle driver and scenario that stage a drought (or publish bands over seeds that roll one), with a livestock opening; extend the event duration or add a declared lead-in phase so the aid workflow fits one season; publish score bands in `LIFECYCLE_DRIVERS`/`DRIVER_BANDS`.

## F-09 — Medium — aid surface has discoverability and data inconsistencies

- **Evidence:** `evaluateDisasterAid` has exactly one production caller, `claim_disaster_aid` (`src/farmbench/tools/registry/disaster-aid.ts:63`); no Night pass evaluates eligibility. `REQUIRED_DOCUMENTS` is a private const in the tool layer (`registry/disaster-aid.ts:18-23`) while the general document id list is in the engine (`disaster-aid.ts:41-45`), and no tool returns which documents are required. The opportunity label says "rates provisional; some pay $0" (`profit-opportunities.ts:254-255`) although `DISASTER_AID_RATES_CENTS` and pools are non-zero (`disaster-aid.ts:21-35`).
- **Fix:** move `REQUIRED_DOCUMENTS` into `disaster-aid.ts`, export a `get_disaster_aid_eligibility` read tool returning the exact `claim_disaster_aid` args, required documents and a same-year due date, and correct the opportunity label to state the actual provisional rates/pools. Add a test that the read tool's output is accepted verbatim by the mutation tool.

## F-10 — Info (verified working, no fix required)

- `createLivestockSystem` wires the `isEventActive` drought flag into the herd tick (`livestock.ts:306-310,450`), alongside wildlife/fox/disease/cooler flags. [[lat.md/livestock#Herds]]
- Event rolling, notice emission and system registration (`events.ts:84-142,227-236`; `systems.ts:17,146`). [[lat.md/events-markets#Events]]
- The 1.5× drought water multiplier and its reserve debit (`livestock-tick.ts:801-802`; `livestock.ts:199-225`), plus feed/water shortfall mortality and condition drift (`livestock.ts:226-255`).
- `claim_disaster_aid` registration and schema (`tools/registry.ts:27,154`; `tools/input-schema-fallbacks.json`), its real ledger posting and scheduled `grant_payment` (`registry/disaster-aid.ts:101-147`), and `grantReceiptsNight` cash settlement (`finance/transfers-night.ts:149-208`).
- Livestock depth-reserve reporting (`registry-livestock-depth.ts:151-176`) and stocking/grazing helper callers in the tick (`livestock-tick.ts:31-39,572-597`).
- Four-phase/1460-tick clock (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), dual-basis scoring (`scoring.ts#scoreFarmRun`), and standard/ruleset separation ([[lat.md/architecture#Rulesets and comparability]]).

## Recommended fix order

1. **F-01, F-02** — make declared drought reduce forage and make pasture acres real; without a withering, grazeable pasture the persona's feed half cannot exist.
2. **F-04, F-03** — price water and bind aid claims to state-backed documents/loss/acres, so drought costs and aid payouts are economically real rather than free or gameable.
3. **F-05** — unify the mortality path so docs, tests and the running season agree on settlement.
4. **F-06, F-07** — expose drought-adjusted demand, cover days and the aid enabling tool in observation; clamp the payout inside the scored year.
5. **F-08, F-09** — add a drought_response driver/scenario, publish its band, and make aid eligibility discoverable through a read tool with correct labels.
6. **Verify** — once runtime I/O is available, rerun `catalog check`, a seed-1 drought driver and a prepared-vs-neglected counterfactual, and rebalance economics/enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates so the strategy can move NAV.
