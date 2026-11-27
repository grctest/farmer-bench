# Stage 4 — Weather, pollination and the bloom gate

**Gate result:** Exposed ✓ (generic climate) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-01, SF-04, SF-06, SF-11).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/weather.md`, `lat.md/crops.md#Crop development`, `lat.md/tool-domains.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| GDD is Celsius with base/upper bounds; °F keys rejected | `phenology.ts#gddForDay:348-371`; `catalog/crops.ts#assertCanonicalGddUnits:55-85` | source-verified | Effective ✓ |
| `predictedFloweringDayFor` publishes a bloom date | `phenology.ts#predictedFloweringDayFor:19-46`, `FLOWERING_GDD_FRACTION:127` | source-verified | Observable (generic) |
| Pollination effect bands include `fs25_boosted` and map oilseed `sunflower` to it | `engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY:491-495`, `#POLLINATION_CROP_HIVES:508-513` | source-verified | **Effective ✗** (SF-06) |
| `pollinationFactor` is live and reaches stand quality for sensitive crops | `bees.ts#pollinationFactor:568`; `agronomy.ts:1537`; `phenology.ts:575-596`; `crop-completion.ts:2517` | source-verified | Effective (oilseed only) |
| Oilseed grain-fill heat path exists and must not be reused for stems | `timing-curves.ts#floweringHeatYieldFactor:638`; `crop-zones.ts#floweringHeatGroup:1201` | source-verified | Guard needed (SF-11) |
| No bloom-stage cut gate; `stageForGdd` uses one season ladder | `phenology.ts#stageForGdd:374-388`; `crop-completion.ts:2394` | source-verified | **Effective ✗** (SF-04) |
| Rain/wind/humidity damage to open blooms has no persisted flower variable | `crop-quality.ts#harvestQualityOverlay:714`; `engine/forage.ts#advanceCuring` (windrow only) | source-verified | Effective ✗ (SF-11) |
| Bee-adjacent bloom-spray notice is live for existing pollinated fields | `bees.ts` bloom-spray path (~1685) | source-verified | Effective (no flower stand) |

## Full trace

- **Public tool / action + schema.** `get_observation`, `get_field_status`, `get_crop_guide`, `manage_hives`/pollination-contract tools in `tools/registry/housing.ts` / `tools/livestock/apiary.ts`; no flower-specific action.
- **Registration / availability predicate.** `registry.ts:578,714`; observation tools phase `*`; a flower stand cannot be created.
- **Handler.** Climate/agronomy/bees systems in `tick.ts:26-43`; `agronomy.ts:775` calls `gddForDay`/`stageForGdd`; `bees.ts:568` computes `pollinationFactor` for sensitive crop ids only.
- **Engine mutation.** Stand quality history accumulates `pollinationFactor` (`phenology.ts:575,596,731-752`) for existing crops; no flower stand.
- **Scheduler / Night caller.** `tick.ts:80-106`; `bees.ts` Night colony pass (~875-1480) reads `floweringFieldIds` from stands.
- **Persisted state and invariants.** `stand.qualityHistory[].pollinationFactor` bounded 0.85–1.15 (`state/invariants.ts:908-931`); no flower record.
- **Observation / alert.** `observe-alerts.ts:2093` reads realized pollination for known stands; no flower bloom/pollination outlook.
- **Ledger / NAV settlement.** Hired hive cost is only a capacity input in scope; no flower grade effect to monetize.
- **Exact symbols.** `phenology.ts:19,109,127,348,374`; `crops.ts:55`; `bees.ts:491,508,568`; `agronomy.ts:1537`; `timing-curves.ts:638`; `crop-zones.ts:1201`; `crop-quality.ts:714`.

## Defects

SF-06 (High): a paid hive cannot change ornamental stem grade. SF-04 (Critical): no bloom cut gate. SF-11 (Medium): bloom weather damage and the wrong heat path.
