# Stage 4 — Mitigation: do aeration or drying change persisted conditions enough to clear the heating flag?

**Question (prompt §3.4):** does aeration or drying change the persisted conditions enough
to clear the heating flag?

**Answer: yes.** Both actions mutate moisture, bushel count, value, grade, the wet-holding
clock and the stamped grain temperature — all read by the same predicate. A completed pass
can move a lot out of the heating state before the next Night.

## What works

- Public actions are exposed and reachable:
  - `manage_storage` (`src/farmbench/tools/registry/storage.ts#storageToolEntries`, order 25,
    `phase: 'M/A/E'`) routes `action === 'aerate'` to `aerateStorage` (2385–2389) and
    `action === 'dry_batch' | 'dry'` to `dryBatch` (2385–2387). `store_grain` (order 26)
    places lots into bins. `get_storage_status` (`observe`, phase `*`) is the read.
  - `aerateStorage` (1705–1749) resolves air from engine weather (`storageAirForDay` with
    `storageWeather(state, seed)`); caller `airTemperatureC`, `grainTemperatureC`,
    `relativeHumidityPct` and `exchangeRatePerHour` are ignored and echoed in `ignoredArgs`
    (1726–1731), so an agent cannot forge a cool, dry fan run.
- `src/farmbench/engine/drying.ts#aerateGrainLot` (2138–2259):
  - Validates lot/air/hours, caps airflow and the engine-owned exchange rate, computes the
    equilibrium moisture via `#aerationEquilibriumMoisturePct` (1191–1206), and moves the
    lot's moisture toward it via `#aeratedMoisturePct` (1209–1228).
  - Posts a real fan-cost ledger entry (`utilities` debit / `cash` credit, 2201–2209),
    checks funds (2198), updates `quantity`, `valueCents`, `grade` (2217–2227) and the
    `storageQuality.moisturePct` copy (2252–2258).
  - Calls `#clearWetClockIfDry` (2243); that helper (drying.ts:435–456) clears both
    `wetHoldingHours` and `wetHoldingLimitHours` once moisture is at/below the catalog safe
    ceiling — removing both the observation flag's hours and the Night loss's wet-bin gate.
- `src/farmbench/engine/storage-logistics.ts#withAerationMetadata` (90–111) stamps
  `grainTemperatureC: air.airTemperatureC`, `grainHumidityPct` and
  `aerationEquilibriumTargetPct` onto the lot. So a cool-air aeration also lowers the
  recorded temperature used by the Night predicate — mitigation touches all three axes.
- `src/farmbench/engine/drying.ts#dryGrainLot` (788–877) removes moisture to a target,
  recomputes quantity/value/grade, calls `clearWetClockIfDry` (854), resets the persisted
  `storageLossPct` and moves the moisture copy (828–839), and drops stale aeration
  equilibrium (842–852). The dry-bean overheat ceiling is `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C
  = 35` (1902) versus `#MAX_DRYING_AIR_TEMP_C = 60` (1893) — a lower threshold for that
  oilseed-adjacent crop, consistent with the lens.

## What is broken or missing for the agent

- **Humid air can re-wet a bin.** `aeratedMoisturePct` approaches equilibrium from either
  side (1209–1228), and `aerateGrainLot` has no guard for `equilibriumMoisturePct >
  lot.moisturePct`. At the tool level the air is engine-derived from *today's* weather, so
  an agent aerating on a humid day can raise moisture and keep/strengthen the heating flag
  while paying the fan cost. The tool result does not report the post-action
  `siloHeatingRisk`, so the agent must re-read `get_storage_status` to notice.
- **Clearing depends on the catalog safe-moisture ceiling.** `clearWetClockIfDry` returns
  the lot unchanged when no grain/oilseed profile or safe-max is found (449–450), so an
  unprofiled lot holds its clock even after aeration. This is deliberate ("unprofiled lots
  keep their clock"), but the agent cannot see why from the storage readout.
- **No dry-run of the heating flag.** `manage_storage` is in the `storage` domain, which is
  not in `DRY_RUN_DOMAINS` (`lat.md/tool-domains.md`), so the agent cannot cheaply preview
  whether a planned aeration clears the flag — it must commit and re-read.

## Fix (file/symbol level)

1. In `src/farmbench/engine/drying.ts#aerateGrainLot` (around 2184–2196), refuse or return a
   warning code when `equilibriumMoisturePct > lot.moisturePct` (or require an explicit
   caller override echoed in `ignoredArgs`), so a humid-day fan run cannot silently re-wet.
2. Add the post-action readout to `aerateStorage`'s result data in
   `src/farmbench/tools/registry/storage.ts` — e.g. `siloHeatingRiskAfter`,
   `wetHoldingHoursAfter` — computed with the same `grainStorageRiskReadout`, so the agent
   can confirm the flag cleared in one call.
3. Expose the catalog safe-moisture ceiling and the wet-clock-clear reason on
   `get_storage_status` so an agent knows whether aeration can clear a given lot.

## Design-doc anchors

- `lat.md/crop-operations.md#Hauling and storage` — `aerationEquilibriumMoisturePct`,
  `mycotoxinRiskIndex`, `clearWetClockIfDry` and `withAerationMetadata` are named as the
  persisted-condition seam; verified live.
- `lat.md/scheduler.md#Standing night automations` — wet-grain drying can also run as a
  Night automation with an energy bill, an alternative mitigation path for an agent that
  pre-commits a standing rule before Night.
