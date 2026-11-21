# Stage 5 — Wet-grain risk

## Intended behavior

An agent should see mycotoxin risk on warm wet storage, silo-heating risk, and advancing wet-holding clocks, and should be punished for ignoring them. `lat.md/crop-operations#Crop operations#Hauling and storage` says `siloHeatingRisk` and `advanceWetHoldingClocks` track wet holding and `mycotoxinRiskIndex` prices warm wet storage; `lat.md/marketing-channels#Marketing channels#Elevator and freight` says wet grain incurs moisture dockage at the elevator.

## What works now

- Wet-holding clocks are real. `advanceWetHoldingClocks` adds the phase window's hours to every stored lot with `wetHoldingHours`/`wetHoldingLimitHours` and emits `limitsReached` when a limit is crossed (`src/farmbench/engine/storage-logistics.ts:127-178`; caller `src/farmbench/engine/market-system.ts:161-182`). Probe with an 800 bu corn lot @25%, limit 48 h: clocks advanced 0 → 24 → 48 → 72 h over three days.
- Notices and settlement are real. The crossing posted `WET_HOLDING_LIMIT` on day 2, and `siloHeatingRisk(moisture>20, temp>20, hours>24)` (`storage-logistics.ts:305-321`) posted `SILO_HEATING` on days 2 and 3 using the provisional 25 C warm-grain assumption (`market-system.ts:198-201,250-266`).
- Night shrink mutates inventory. The probed lot lost 1 bu/day (800 → 797) through the silo-heating decay path; standard runs use the legacy 0.001/day rate and realism-v1 prepped bins use `binPrepSpoilageMultiplier` (`market-system.ts:188-244`).
- Mycotoxin dockage is wired on the sale path. `sell_spot` calls `mycotoxinRiskIndex(lot.moisturePct, 20, lot.wetHoldingHours)` and downgrades to `sample` grade when the index reaches 50 (`src/farmbench/tools/registry/markets.ts:427-438`; index formula `drying.ts:407-428`). `settle_elevator` reports `mycotoxinRisk`, `mycotoxinSuspect`, and a `mycotoxin_dockage` ticket line when applicable (`logistics.ts:663-667,771-789`; `elevator.ts#buildSettlementTicket:731-743`).
- `bin_entry` surfaces a dust/fire advisory naming aerate/unload for warm wet grain (`src/farmbench/tools/registry/operations.ts:459,537`).

## What is broken or missing now

1. **Wet-holding clocks start only in `store_grain`.** `wetHoldingHours: 0` and `wetHoldingLimitHours: holdingHours.min` are written when grain is stored (`src/farmbench/tools/registry/storage.ts:1243-1246`). A lot harvested and left in the yard has neither field; the seed-1 harvest probe showed `wetH: undefined, limit: undefined`. Such a lot decays by generic 0.001/day open-air exposure (`market-system.ts:224-241`) with no limit notice and no silo-heating notice, so the most vulnerable grain is the least visible.
2. **The starter bin cannot hold the harvest.** A 40-acre corn harvest was 1,343 bu versus 1,000 bu of bin capacity; `move` returned `UNSAFE_STORAGE` (probe, stage 3). The agent therefore cannot start wet-holding clocks for the whole lot without bin capital.
3. **Mycotoxin threshold is slow and uses a fixed temperature.** At the maximum non-rejected corn moisture (22%) and the hard-coded 20 C, the index grows by `(22-14)*10*hours*0.002 = 0.16*hours`; reaching 50 takes ~313 holding hours (13 days). Silo-heating shrink and elevator rejection bite much earlier, so mycotoxin dockage is rarely the binding constraint. The 20 C is explicitly provisional (`markets.ts:429`).
4. **No pre-sale risk readout.** The agent sees `ELEVATOR_REJECTED` only when it attempts a sale, and `mycotoxinRisk` only in the sale result. There is no `get_moisture_status`/`get_storage_status` tool (stage 4) and no observation field for mycotoxin risk, so risk cannot be managed before the attempt.
5. **Wet-holding limit uses the profile min only.** `wetHoldingLimitHours` is set to `holdingHours.min` (corn 24 h, soybean 72 h in the catalog), so the `WET_HOLDING_LIMIT` notice fires at the conservative bound even when the profile allows 48/120 h; the message correctly labels it provisional (`market-system.ts:178`).

## Exact fixes

- In `applyHarvestWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts#applyHarvestCompletion`, lot creation at `:962-989`), stamp `wetHoldingHours: 0` and `wetHoldingLimitHours` from `handlingProfile.short_term_holding_hours.max` whenever `harvestMoisturePct` exceeds the safe-storage range, even for lots not yet in a bin. Then `advanceWetHoldingClocks` covers yard-cured grain too.
- Add a `moistureRisk` view to `buildObservation` and a `get_storage_status` tool listing per-lot `mycotoxinRiskIndex` (using weather-derived grain temperature when available), `siloHeatingRisk`, and remaining wet-holding hours, with `enablingTool: 'manage_storage'` and `action: 'dry_batch'|'aerate'`.
- Lower/retune the mycotoxin suspect threshold from a single 50 index to a published 2-band rule (e.g. suspect at >=35, sample-grade at >=60) and source grain temperature from the bin-air seam proposed in stage 4; keep the current formula as the documented fallback.
- On `UNSAFE_STORAGE` from `manage_storage move` (`storage.ts:691-703`), return the overflow-haul preview already computed and name `build_root_storage`/bin purchase as enabling options so the agent has a recovery path.
