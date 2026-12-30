# 3. Best and worst field conditions

## Scope

Dry/level/stone-free standing stand vs wet/lodged/tangled/weedy, rocky ground,
slope and high-moisture grain; ask whether conditions reach the loss math and
whether the agent sees them before committing the header.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Lodging raises bounded header loss | `harvest.ts#combineLossFromSettings` reads `lodgingPct`, adds `min(6, lodged*0.08)` rotor loss (`harvest.ts:403`) | source-verified | pass |
| Lodging reaches settlement | `crop-completion-harvest.ts:1100` and `crop-zone-commit.ts:484` compute `lodgingPercentFromWeather` and pass to `combineLossFromSettings` | source-verified | pass |
| Lodging is persisted stand state | No stand field; recomputed from same-day `dailyWeather` | source-verified | **fail (GH-02, Medium)** |
| Wet/un-trafficable field gates harvest | `registry-work-order-harvest.ts:260,571` `FIELD_NOT_TRAFFICABLE`; `harvest-gates.ts:287`; `work-windows.ts#workWindowGate` reads cached `trafficable` | source-verified | pass |
| `buildObservation` discloses field trafficability | `observe.ts` field projection publishes `trafficable`; `work-windows` alerts (`TRAFFICABILITY`); `get_field_status` | source-verified | pass |
| Pre-commit lodging alert exists | `observe-alerts.ts:1932-1958` `crop:lodging:<field>` with `enablingTool: get_field_status` when lodging ≥ 30% | source-verified | pass |
| Stone state reaches header risk | `rockIngestionOutcome` (`harvest.ts:542`) from `field.stoneLoad > 0`; `applyHarvestDowntime` holds the combine out of service | source-verified | pass |
| High moisture raises header loss | No moisture term in `combineLossFromSettings`; moisture drives grade/drying/wet holding instead | source-verified | **partial (documented gap)** |
| Slope | Soil-class slope feeds field weather; no slope term in header loss | source-verified | partial |
| Committed expectations | `equipment-grain-header-20ft.test.ts` F-10 (lodging) | committed-artifact | expectation only |

## Full trace

- **Exposed tool:** harvest gate data returned on `harvest_crop` rejection;
  `get_field_status` / `get_storage_status` for condition reads.
- **Handler:** `registry-work-order-harvest.ts` checks
  `harvestWindowBlock` / `harvestFrostRefusal` and `FIELD_NOT_TRAFFICABLE`
  before creating the order; corn completion re-checks at completion.
- **Engine mutation:** `crop-completion-harvest.ts` computes
  `lodgingPercentFromWeather` from `dailyWeather`, passes `lodgingPct` to
  `combineLossFromSettings`, and `rockIngestionOutcome` to `applyHarvestDowntime`.
- **Persisted state:** field `trafficable`, `stoneLoad`; `combineLossApplied`
  on the lot; machine `outOfService`/`readyTick` after rock ingestion.
- **Observation/alert:** `crop:lodging:<field>` event alert,
  `machine:mud:<id>` alert, trafficability in field view.
- **Ledger/NAV:** rock damage charges `ROCK_INGESTION_DAMAGE_CENTS` and repair
  downtime; no ledger entry for lodging itself.
- **Evidence class:** source-verified.

## Stage verdict

**Partially functional.** Weather, trafficability, lodging and stone state are
live gates. The lodging signal is same-day only (GH-02), and moisture/slope do
not enter the header loss equation. A header does not behave identically in
good and bad conditions, so a real condition model exists, but it is incomplete.
