# Stage 8 — Harvest timing: right, too early, too late

Verdict: **fully functional** (all gates pass). Evidence: source-verified +
committed-artifact. Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `harvest_field`, `start_work_order` (operation `harvest`), `get_field_status`, `predictedHarvestMoistureFor` (w3 read), `manage_harvest`; `zoneId`/`zones[]`, `acres`, `headerId`, `trafficOverride`, `frostOverride`. |
| Registration / availability | `registry/field-work.ts` orders 18–19, phase `M/A/E`; `get_field_status` phase `*`; work orders `M/A/E` with `available` predicates. |
| Handler → engine mutation | `registry-work-order-harvest.ts#createHarvestWorkOrder` (catalog window advisory + frost/traffic gates), `crop-completion-harvest.ts#applyHarvestCompletion`, `harvest.ts#harvestToInventory`. |
| Scheduler / Night caller | `scheduler/index.ts#runScheduler` gates completion; `agronomy.ts` night pass ages held lots. |
| Persisted state / invariants | lot `moisturePct`, `grade`, `valueCents`, `storageQuality`, `harvestReport` (`contractSettlementMode`, `contractFactor`, `daysBeforeMaturity`-derived inputs); work-order `effectData.headerMismatch`/`frostQualityRisk`. |
| Observation / alert | field status publishes predicted harvest moisture, frost gate and enabling tool; `outside_catalog_window` advisory; `WORK_WINDOW_CLOSED`, `FIELD_NOT_TRAFFICABLE` specific codes. |
| Ledger / NAV | harvested lot value posted into inventory → NAV; no cash until sale. |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Harvest window Aug 15–Oct 15, tuber water 75–80 %, 7–14-day holding | `catalog/data/crops/potato.json#harvest.window`; `catalog/data/grain-handling.json` potato row (`typical_harvest_moisture_pct 75–80`, `short_term_holding_hours 168–336`) | committed-artifact | present and inside the 365-day horizon |
| `estimateFieldHarvestMoisturePct` / `moistureCoupledHarvestLossPct` consumed where a fresh/potato grade applies | `crop-completion.ts#estimateHarvestMoisture` returns `null` for `handling_class === 'root'` (potato), so `crop-completion-harvest.ts` sets `harvestLossPct = 0` and passes no moisture grade; `harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct` are live for grain/produce paths | source-verified | potato is **not** priced as grain moisture — the desired behavior; tuber-water helpers are published but intentionally not applied to root lots |
| `drydownMoisture` / `moistureDiscountCents` exist and are live for grain | `harvest.ts#drydownMoisture`, `#moistureDiscountCents` | source-verified | present; no potato application by design |
| Too early: immature/thin skin/low specific gravity/poor storability | `crop-quality.ts#potatoCureOutcome` early-lifting penalties (days >5 reduce storability; ≥10 caps at US No. 2; ≥20 sample); `crop-completion.ts#daysBeforeMaturityForStand` | source-verified | live |
| Too late: blight/frost/rot/mud trafficability | `weather.ts#frostHarvestGate`, `soil.ts#isTrafficable`, `potatoCureOutcome.daysDelayed` penalty, `potatoCellarRotSharePct` | source-verified | live |
| Frost/drydown forecast in `get_field_status` before booking the harvester | `registry/observability.ts#getFieldStatus` publishes predicted harvest moisture and frost/window alerts with `enablingTool` | source-verified | live |

No open findings. No runtime harvest booking was performed.
