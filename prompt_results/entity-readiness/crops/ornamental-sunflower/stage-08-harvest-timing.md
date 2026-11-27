# Stage 8 — Harvest timing: right, too early, too late

**Gate result:** Exposed ✗ · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-02, SF-04, SF-10, SF-11).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Yield and harvest`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Generic harvest orders expose traffic/frost/moisture gates | `tools/registry-work-order-harvest.ts:32`; `harvest.ts#drydownMoisture:139` | source-verified | Exposed ✓ (grain) |
| Oilseed grain-fill/heat curves are live and must not price stems | `timing-curves.ts#floweringHeatYieldFactor:638`; `crop-zones.ts#floweringHeatGroup:1201` | source-verified | Guard needed (SF-11) |
| No bloom-stage cut window is derived from persisted GDD for stems | `phenology.ts:374`; `crop-completion.ts:2394` | source-verified | **Effective ✗** (SF-04) |
| No stem-length/bloom-quality gate at settlement | `harvest.ts#harvestToInventory:538-628` | source-verified | Effective ✗ (SF-03) |
| No weather forecast is published before a stem cut is booked | `observe-views.ts:1589`; `observe-alerts.ts:2309` | source-verified | Observable ✗ (SF-10) |
| Rain/wind/petal shatter has no persisted damage variable | `crop-quality.ts#harvestQualityOverlay:714`; `engine/forage.ts#advanceCuring` | source-verified | Effective ✗ (SF-11) |

## Full trace

- **Public tool / action + schema.** `harvest_field` in `tools/registry-work-order-harvest.ts:32`; no ornamental cut action. Schemas at `tools/input-schema-fallbacks.ts:881`, validation at `runner/tool-validation.ts:39`.
- **Registration / availability predicate.** `registry.ts:578,714`; no ornamental stand to target.
- **Handler.** `createHarvestWorkOrder` and `crop-completion.ts:2394`; generic completion applies combine/header and grain-moisture logic.
- **Engine mutation.** Grain harvest mints a graded bushel lot; stem harvest would need a bloom gate and stem grade — absent.
- **Scheduler / Night caller.** `scheduler/index.ts:234` (`machine_operator` for `harvest`); `tick.ts:26-43`.
- **Persisted state and invariants.** Lot `grade`/`quantity`/`unit` validated at `state/invariants.ts:102`; no stem lot.
- **Observation / alert.** `predictedFloweringDay` exists for known stands; no bloom series or rain-at-cut alert for stems.
- **Ledger / NAV settlement.** Generic harvest costs post; no stem cut posts.
- **Exact symbols.** `registry-work-order-harvest.ts:32`; `harvest.ts:139,538`; `timing-curves.ts:638`; `crop-zones.ts:1201`; `crop-completion.ts:2394`; `observe-views.ts:1589`.

## Defects

SF-04 (Critical): no bloom gate or cut window. SF-02 (Critical): no cutter. SF-10/SF-11 (Medium): no forecast and no open-bloom weather damage.
