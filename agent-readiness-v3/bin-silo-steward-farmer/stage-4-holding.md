# Stage 4 — Holding (wet-holding clocks, silo heating, aeration/equilibrium)

## Intended behavior (design)

`lat.md/crop-operations#Crop operations#Hauling and storage` says `siloHeatingRisk` and `advanceWetHoldingClocks` track wet holding, and `aerationEquilibriumMoisturePct` / `mycotoxinRiskIndex` price aeration and warm wet storage. A steward should watch clocks, aerate toward equilibrium, and sell before quality decays.

## What works now

- `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:128-178`) is **live**: `src/farmbench/engine/market-system.ts:161-182` calls it every phase with the phase-window elapsed hours; lots crossing their limit push `WET_HOLDING_LIMIT` notices (`:167-181`).
- `siloHeatingRisk` (`src/farmbench/engine/storage-logistics.ts:305-321`) is **live** in the Night pass (`market-system.ts:250-266`) with a provisional 25 C warm-grain assumption, posting `SILO_HEATING` notices; the wet-bin shrink path uses `siloHeatingLossBu` (`:242-249`).
- **Probe (`F-02`, seed 1, restored state):** a binned wet lot at 35% moisture advanced `wetHoldingHours` 0→24→48→72 over three nights, quantity 500→499→498→497 bu, with one `WET_HOLDING_LIMIT` notice and two `SILO_HEATING` notices. Real state mutation and real notices.
- Mycotoxin risk is live via `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:408-428`) in both sale paths (`src/farmbench/tools/registry/logistics.ts:663-669`, `src/farmbench/tools/registry/markets.ts:430-438`).

## What is broken / missing now

- **BS-02 (High, NEW): no aeration action exists.** `manage_storage` allowed actions are `estimate|prep_bin|enter_bin|dry|dry_batch|move` (`src/farmbench/tools/registry/storage.ts:779-786`); probe `manage_storage {action:'aerate'}` → `VALIDATION_ERROR` with that list. `aerationEquilibriumMoisturePct` (`src/farmbench/engine/drying.ts:368-383`), `aeratedMoisturePct` (`:386-405`) and `resolveAerationHumidity` (`src/farmbench/engine/harvest-moisture.ts:176`) have no live caller (full-tree grep; only public re-exports in `src/farmbench/public/engine*.ts`). The persona's signature move — aerating grain toward equilibrium — is impossible through the public surface.
- **BS-07 (Medium): clocks only start in `store_grain`, not at harvest.** `store_grain` sets `wetHoldingHours:0` / `wetHoldingLimitHours` only for wet lots (`storage.ts:1202-1252`). Harvest lot creation (`src/farmbench/engine/crop-completion.ts:962-989`) sets neither, so grain left in the yard has no clock; combined with the 1,000 bu opening bin, a full wet lot often cannot be binned to start one.
- **BS-09 (Low): no advance warning / enabling tool.** `WET_HOLDING_LIMIT` and `SILO_HEATING` notices fire only after risk materializes; `noticeEnablingTool` (`src/farmbench/engine/observe.ts:1953-1966`) maps only five codes and does not include these, so the agent gets no `dry_batch`/`aerate` recovery hint attached to the notice. Mycotoxin sample-risk is computed only at sale.
- `siloHeatingRiskLots` (`src/farmbench/engine/storage-logistics.ts:328-351`) and `SILO_HEATING_EVENT_PROPOSAL` (`:369-389`) are a published helper and a proposal; the live notice path calls `siloHeatingRisk` directly, so the "flare" event is not wired.

## Exact fixes

1. Add an `aerate` action to `manage_storage` in `src/farmbench/tools/registry/storage.ts`: accept `lotId`/`structureId` + `airflowHours`, read relative humidity from the weather forecast, compute EMC with `aerationEquilibriumMoisturePct`, move `lot.moisturePct` toward it with `aeratedMoisturePct`, and post fan energy to the `utilities`/`cash` ledger. Add `aerate` to `allowedActions` (`:779-786`) and to the fallback schema keys.
2. Stamp `wetHoldingHours:0` and `wetHoldingLimitHours` on wet harvest lots at `src/farmbench/engine/crop-completion.ts:962-989` from the handling profile, so un-binned wet grain has a clock.
3. Extend `noticeEnablingTool` (`src/farmbench/engine/observe.ts:1953-1966`) for `WET_HOLDING_LIMIT`/`SILO_HEATING` → `manage_storage` (`dry_batch`/future `aerate`), and surface `mycotoxinRiskIndex` in `get_inventory` so the agent sees sample-risk before sale.
4. Either wire `SILO_HEATING_EVENT_PROPOSAL` as a real seeded event or mark it explicitly as a design note in `lat.md/crop-operations#Hauling and storage`.
