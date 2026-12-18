# Stage 4 — Live settlement path

**Verdict: Partially functional.** A real aphid haircut reaches the harvested lot
through daily `cumulativeQuality`, but the dedicated harvest `pestSettledValueFactor`
/ `pestSettlementEconomics` block is fed the disease-pressure variable, so pure
aphid outbreaks get no extra factor and the published `pestEconomics` is misleading
(SA-02, High). Evidence class: **source-verified** (static; no runtime probe).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed — live path symbols exist | Pass | `pests.ts#advancePestPressure:87`, `#pestSettlementEconomics:820`, `#pestSettledValueFactor:713`; `crop-completion-harvest.ts:1348–1398` | source-verified |
| Reachable — nightly agronomy caller | Pass | `agronomy.ts:1650–1755`; `tick.ts#runTick:102–104` runs agronomy before finance/scoring | source-verified |
| Executed — mutation persists | Pass | `advanceFieldCrop` (`crop-completion.ts:1848–1916`) compounds pest quality into `stand.cumulativeQuality`; harvest builds lot at `crop-completion-harvest.ts:1407–1469` | source-verified |
| Effective — aphid pressure changes lot value | Partial | Yes via `quality.valueFactor` and `harvestedYieldPerAcre` → `valueCentsPerUnit` (1465–1469); **no** via `pestValueFactor` because it uses `diseasePressure` (1358–1366) | source-verified |
| Effective — economics named correctly | **Fail** | `pestEconomics` (1389–1398, 1580) uses `pressure: diseasePressure` for an aphid profile | source-verified |
| Observable | Pass | `harvestReport.cumulativeDailyQuality:1474`; `pestEconomics` persisted on lot (`storage-state.ts:111`); advisory `pestPressure` block | source-verified |
| Settled / durable | Pass | Lot appended to `state.inventory` (`crop-completion-harvest.ts:1661–1666`); grain tank tracks bushels (1687–...); sale reads `valueCentsPerUnit` (`market-sale-paths.ts:643–660`) | source-verified |
| Repeatable / economical | Not probed | No fixed-seed harvest run (SA-05) | source-verified (limitation) |

## Complete trace

- **Public tool/action and schema:** `harvest_crop` work order via
  `createHarvestWorkOrder`/scheduler; `manage_harvest action=status` publishes
  `harvestSummaries` (`lat.md/crops.md:70`); no caller supplies a lot value factor
  or pest pressure at harvest.
- **Registration and availability:** work-order tools registered once in the
  `field_work`/`operations` groups (`lat.md/tool-catalog.md:76–82`).
- **Handler:** `crop-completion-harvest.ts#applyHarvestCompletion` (1100–1574)
  builds `diseasePressure` from `stand.infectionPressure` for soybean (1189–1213),
  resolves `settlementProfile` with `persistedProfileId` (1348–1357), computes
  `pestValueFactor` (1358–1366) and `pestEconomics` (1389–1398).
- **Engine mutation:** the nightly agronomy pass stamps
  `field.cropQuality.settledPestProfileId` (`agronomy.ts:2066–2080`); harvest
  creates the graded lot (`harvestToInventory` choke point,
  `lat.md/crops.md:82`) and posts the harvest ledger (`postHarvestLedger`).
- **Scheduler/Night caller:** `tick.ts#runTick:102–104` canonical order —
  scheduler completes work orders, agronomy advances pressure/quality, finance
  and scoring read the settled lot.
- **Persisted state and invariants:** lot `valueCentsPerUnit`, `grade`,
  `pestEconomics`, `harvestReport.cumulativeDailyQuality`; `assertStateInvariants`
  runs after the tick (`tick.ts:117`); harvest-summary invariant
  (`lat.md/crops.md:70`) reconciles `netCents`.
- **Observation/alert:** `harvestReport` fields; `get_field_status` / pest desk
  advisory reads; no hidden pressure (scouting history persists).
- **Ledger/NAV settlement:** `market-sale-paths.ts#settledLotPriceCents:639–709`
  uses the lot's `valueCentsPerUnit` (book value) capped by the grade-adjusted
  market quote; `scoring.ts#computeNav` prices inventory from persisted lots.
- **Exact source symbols:** `agronomy.ts:940,1691–1755,2066–2080`;
  `crop-completion-harvest.ts:1095,1147,1197,1348,1363,1389,1465,1580`;
  `pests.ts#pestSettledValueFactor:713`, `#pestSettlementEconomics:820`;
  `tick.ts#runTick:83–120`.

## Finding

**SA-02 (High).** See [findings-and-fixes.md](findings-and-fixes.md). Fix: derive a
per-guild pressure at harvest and pass the guild matching `settlementProfile.kind`
to `pestSettledValueFactor`/`pestSettlementEconomics`; keep `diseasePressure` only
for disease profiles. Positive: severe aphid outbreak lowers `pestValueFactor`
and `pestEconomics` names aphid pressure. Negative: disease pressure no longer
moves an insect profile's value factor; zero aphid pressure leaves factor 1.

Not a re-opening of V-05: `pestSettledValueFactor` is live and applies the aphid
profile's `0.2` loss — it is the *pressure argument* (disease-derived) that is wrong.
