# Stage 6 — Hazards

**Verdict: Partially functional (source-verified; not runtime-probed).**

## Tool surface and trace

| Gate | Public tool / action | Schema & registration | Handler | Mutation / effect | Observation | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `manage_livestock action=feed` with `moldRisk` | `livestock.ts:131-140`; `moldRisk` admitted | `feedLivestock` (`registry-livestock.ts:700-780`) | `assessFeedHazard` sets `MYCOTOXIN_RISK`, `COPPER_TOXICITY`, `ACIDOSIS_RISK`, `SPECIES_CROSS_USE`; health penalty, `valueFactor`, hazard code | `hazard`, `hazardNote`, `feedHazardCode` | source-verified |
| Exposed | `manage_livestock action=minerals` (aliases `mineral`, `supplement_minerals`) | `registry-livestock-followups.ts:1612-1616` | `mineralsFollowup` `:692-897` | `supplementMinerals` + `mineralBalancingDose`, clears one state-derived deficiency flag; copper poisoning path below | returns `minerals`, `balance`, `clearedFlags` | source-verified |
| Exposed | `manage_livestock action=set_mineral_deficiencies` | alias map `:1616` | `deficienciesFollowup` `:898+` | persists deficiency flags | — | source-verified |
| Copper poisoning | `assessCopperPoisoning` + `applyCopperPoisoning` | `livestock-nutrition.ts:558-700, 781-885`; `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` (`:95`) | `mineralsFollowup` at `:801-870`; also feed handler `allowHazard` branch (`registry-livestock.ts:751-800`) | posts vet cost ledger, health hit, deaths, treatment record with withdrawal ticks; per-head SEIR or group fallback | `COPPER_TOXICITY` outcome tag, `withdrawalDays`, `deathsHead`, `vetCostCents` | source-verified |
| Treatment & withdrawal | `manage_livestock action=treat` / sale gate | `recordTreatment`, `checkLivestockSaleAllowed` (`livestock-health.ts`), `withdrawalTicksRemaining` | `livestockSaleGate` (`livestock-sale-gate.ts:494+`) blocks the sale | persisted treatment row gates sale | `withdrawal.ticksRemaining`, `blockingTreatmentId` | source-verified |
| Sale outlets | `manage_livestock sell`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction, processor delivery | gate call sites: `registry-livestock.ts:2698`, `animal-care.ts:1307`, `markets.ts:2013`, `registry-livestock-sales.ts:424,1521`, `registry-livestock-depth.ts:286,529` | `livestockSaleGate` returns `allowed:false` before any cash/inventory move; every caller returns `state: gate.state` with no posting | — | refusal code + `enablingTool` | source-verified |
| Feed safety hold | `manage_livestock action=manage_feed_safety` (sample/hold/release/dispose/replace) | mentioned in tool description; handler in followups | `isLotQuarantined` blocks feed (`FEED_HOLD`) and all sale outlets via `lotFoodSafetyBlock` | persists lot assay/quarantine | `FEED_HOLD`, `FEED_SAFETY_HOLD` | source-verified |
| Night hazard lot | `feedHazard` + `feedHazardLotNotice` | `livestock-tick.ts:1415-1485` | downgrades feed quality, health/mortality; posts named `FEED_HAZARD_LOT` notice once per herd-night | — | notice | source-verified |

## Checks

- **Caller cannot bypass the gate with a price/grade/transport argument:** outlets ignore caller price marks (`process_livestock` lists `grade`, `weightKg`, `avgWeightKg`, `daysSinceBirth` as `ignoredArgs`), price from persisted state, and gate before settlement. Source-verified.
- **Rejected calls do not partially debit:** all gate callers return before inventory/cash mutation and set `state: gate.state`; `feedLivestock` validates every component lot before the debit loop.
- **Mold opt-in is unreachable:** `allowHazard` is read by `feedLivestock` but not in the generated schema (RF-02), so feeding a moldy/copper lot can only fail — the refusal's `allowHazard` recovery cannot be expressed.
- **Composition coverage is thin:** only `mineral-mix` and `sheep-mineral` have `FEED_COMPOSITION_CATALOG` profiles; other feed SKUs fall through to generic cross-use/abrupt-switch branches (RF-10, still open).
- **Hazard-lot factor collapses bands:** `feedHazardHealthFactor` is called with a multiple-of-tolerance (2/4) and tolerance 1, clamping both bands to 0 (RF-11).

## Stage verdict

The hazard and withdrawal machinery is live and enforced at every sale outlet; two reachability/coverage defects limit the advertised hazard-testing surface (RF-02 High, RF-10/RF-11 Low).
