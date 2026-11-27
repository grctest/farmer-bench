# Stage 8 — Harvest timing: right, too early, too late

**Verdict: Partially functional.** Field moisture estimation, moisture-coupled loss, drydown forecast and the 15% severe gate are live and observed. `moistureDiscountCents` is advisory-only at cash settlement (B-11); the forecast is published in `get_field_status`. No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Window Jul 5–Aug 10, 16–20% field, 12.5–13% ideal, 12–13% safe, 15% severe | `barley.json:45-57`; grain-handling barley profile | source-verified | Exposed/Effective |
| `estimateFieldHarvestMoisturePct` | `harvest-moisture.ts:30`; reached via `estimateCalibratedHarvestMoisturePct` `crop-completion.ts:400-412` | source-verified | Executed |
| `moistureCoupledHarvestLossPct` | `harvest-moisture.ts:342`; live `crop-completion.ts:841-852` | source-verified | Executed |
| `drydownMoisture` | `harvest.ts:91`; consumed in `moistureSettlementPreview:543`, observation `observe-views.ts:400` | source-verified | Observable |
| `moistureDiscountCents` | `harvest.ts:136`; **only** advisory preview `harvest.ts:528-544` | source-verified | Gap (B-11) |
| Severe 15% gate at sale | `markets-tool-sell-spot.ts:297-327`; `logistics.ts:292` | source-verified | Effective (B-03 for other outlets) |
| 7-day predicted harvest moisture in `get_field_status` | `observability.ts:348-357` via `predictedHarvestMoistureFor` | source-verified | Observable |
| Early: drying bill/shrink/test weight; late: shatter/germination/mycotoxin | `buildSettlementTicket` `elevator.ts:755-798`, `shatterLossFactor` `timing-curves.ts:497-511`, `grainGradeAfterAging` `markets.ts:817` | source-verified | Effective |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (`observability.ts:182-190`) publishes `predictedHarvestMoisture` (`:348-357`); `get_harvest_plan`/observe-views publishes `moistureDiscountCents` and `projectedMoisturePct` (`observe-views.ts:400`); `harvest_field`/`schedule_harvest` accept `fieldId`, header/convane/fan/speed settings. `manage_storage` exposes `planDryerBatch`/`estimateDrying`.
- **Registration/availability predicate.** Observe tools `phase: '*'`; harvest work-order tools are `field_work` with capacity/header binding at activation (`registry-work-order-harvest.ts:144`, `registry-work-order-activation.ts:837-852`).
- **Handler.** `estimateHarvestMoisture` (`crop-completion.ts:367-413`) resolves the grain profile, maturity ordinal, weather drydown and field microclimate; `moistureCoupledHarvestLossPct` prices wet/delayed loss (`:841-852`); `moistureSettlementPreview` surfaces the per-point rule for the agent.
- **Engine mutation.** Harvest completion writes lot `moisturePct`, `testWeight`, `grade`, `valueCentsPerUnit`, `harvestReport` (`crop-completion.ts:1152-1199`, `harvest.ts:418-476`); no mutation from the advisory preview.
- **Scheduler/Night caller.** `createSchedulerSystem` executes harvest orders; night storage shrink ages lots (`market-system.ts:293-354`); `runTick` invariant gate.
- **Persisted state + invariants.** `InventoryLotState.moisturePct`, `testWeight`, `grade`, `harvestReport`, `wetHoldingHours` (`storage-state.ts:27-59`); `harvestToInventory` asserts safe-integer cents/quantity (`harvest.ts:438-459`); lot IDs unique via work-order id (`L-${order.id}`).
- **Observation/alert.** `get_field_status` predicted harvest moisture is the before-booking signal; elevator rejection returns `ELEVATOR_REJECTED` with `enablingTool: manage_storage`, `action: dry_batch`, `targetMoisturePct` (`sell_spot:313-325`); no caller price can override.
- **Ledger/NAV settlement.** Actual dockage via `buildSettlementTicket` shrink/drying/grade lines (`elevator.ts:755-798`) and elevator buyer terms (`:490`), not via `moistureDiscountCents` (B-11); lot value enters NAV inventory bucket (`scoring.ts:452-509`).
- **Exact source symbols.** `harvest-moisture.ts#estimateFieldHarvestMoisturePct:30`, `#moistureCoupledHarvestLossPct:342`; `harvest.ts#drydownMoisture:91`, `#moistureDiscountCents:136`, `#moistureSettlementPreview:528`; `crop-completion.ts#estimateHarvestMoisture:367`; `observability.ts:348-357`; `markets-tool-sell-spot.ts:297-327`.
- **Evidence class.** `source-verified`. `runtime-probed`: none.

## Gap carried forward

B-11 (`moistureDiscountCents` advisory-only), B-03 (severe gate not uniform across outlets). Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md).
