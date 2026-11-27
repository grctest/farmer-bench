# Stage 8 — Harvest timing: right, too early, too late

**Gate result:** Exposed ✗ (no cut window) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (CF-02, CF-04, CF-10, CF-11).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Yield and harvest`, `lat.md/crop-operations.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Generic harvest work orders expose stage/moisture/weather gates | `tools/registry-work-order-harvest.ts:32`; `engine/application-constraints.ts#headerCompatibilityForCrop:1271` | source-verified | Exposed ✓ (generic) |
| Field moisture forecast/drydown is live for grain | `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`; `harvest.ts#drydownMoisture:139` | source-verified | Effective (grain only) |
| Rain/wind/heat at anthesis is graded for known crops | `timing-curves.ts#floweringHeatYieldFactor:638`; `crop-zones.ts#floweringHeatGroup:1201` | source-verified | Effective (no flower row) |
| No bloom-stage cut gate exists for any crop | `crop-completion.ts#applyCropWorkOrderCompletion:2394` (no `flowering` condition on a cut) | source-verified | **Effective ✗** (CF-04) |
| No stem-length/bunch-quality gate is consumed at settlement | `harvest.ts#harvestToInventory:538-628` (moisture/test-weight only) | source-verified | Effective ✗ (CF-03) |
| Four cut dates are not derived from persisted GDD for flowers | `phenology.ts` single `gddTarget`; `crop-completion.ts:980` | source-verified | Repeatable ✗ (CF-04) |
| No weather forecast is published before a flower cut is booked | `observe-views.ts:1589`; `observe-alerts.ts:2309` | source-verified | Observable ✗ (CF-10) |

## Full trace

- **Public tool / action + schema.** `harvest_field` (field_work, M/A/E, `fieldId`, `acres`, `headerId`, `trafficOverride`, `frostOverride`) in `tools/registry-work-order-harvest.ts:32`; no `cut_flowers` action. Schema fallbacks at `tools/input-schema-fallbacks.ts:881`, validation at `runner/tool-validation.ts:39`.
- **Registration / availability predicate.** `TOOL_REGISTRY:578`; `maybeActivateCropWorkOrder` binds a machine/operator; a flower stand cannot be created, so the order cannot target it.
- **Handler.** `createHarvestWorkOrder`/zoned variant in `tools/registry-work-order-harvest.ts`; completion in `crop-completion.ts#applyCropWorkOrderCompletion:2394`.
- **Engine mutation.** Grain harvest mints a graded lot and resets/terminates the stand; a cut-flower cut would need a flowering gate, a stem/grade gate and regrowth — none implemented.
- **Scheduler / Night caller.** `scheduler/index.ts:234` binds `machine_operator` for `harvest`; `tick.ts:26-43`.
- **Persisted state and invariants.** Lot `grade`, `quantity`, `unit`, `valueCents`; stand `stage`/`gddAccrued` validated at `state/invariants.ts:830`. No flower lot to validate.
- **Observation / alert.** `predictedFloweringDay` exists for generic stands (`observability.ts:1438-1547`); no per-cut bloom series or rain-at-cut alert for flowers.
- **Ledger / NAV settlement.** Generic harvest posts costs and lot value; no flower cut posts.
- **Exact symbols.** `registry-work-order-harvest.ts:32`; `harvest-moisture.ts`; `harvest.ts:139,538`; `timing-curves.ts:638`; `crop-completion.ts:2394`; `observe-views.ts:1589`.

## Defects

CF-02 (Critical): no cutter to book. CF-04 (Critical): no `flowering` cut gate or derived cut dates. CF-10/CF-11 (Medium): no stem/grade forecast and no open-bloom weather damage.
