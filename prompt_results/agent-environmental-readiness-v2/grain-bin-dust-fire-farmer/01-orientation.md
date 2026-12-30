# 01 — Orientation

## Scope

Can the agent see bin moisture, temperature, dust-fire score and spoilage state at the start
of a grain-safety decision, through the public tool surface?

## What is exposed (source-verified + runtime-probed)

| Surface | Moisture | Grain temp | Dust-fire score | Wet clock | Spoilage | Notes |
|---|---|---|---|---|---|---|
| `get_observation` → `infrastructure.binDustRisk` | — | — | yes (`riskIndex`, `advisory`) | — | — | scored on the day's air temperature (`weatherView.tMaxC`), not the lot's grain temperature |
| `get_observation` → `storage.lots[]` | yes | yes (`grainTemperatureC`, when recorded) | no | yes (`wetHoldingHours`) | no (`mycotoxinRiskIndex`, spoilage reads) | no loss-risk flag; no dust load |
| `get_observation` → `storage.binEntrySafety` | — | — | — | — | — | oxygen (always safe-air default), harness, observer sources |
| `get_storage_status` | yes | yes (`grainTemperatureC` + `grainTemperatureSource`) | **no** | yes + limit | `nextDaySpoilagePct` | has mycotoxin index, heating, sample-grade suspicion |
| `get_bin_safety_status` | yes | yes | yes + `advisory` + `lossRisk` | yes + limit | no | also returns `binEntry {allowed, reasons}` and the persisted gate inputs |

Key symbols: `src/farmbench/tools/registry/observability.ts` (`get_storage_status`),
`src/farmbench/tools/registry/infrastructure.ts` (`get_bin_safety_status` at line 539),
`src/farmbench/engine/observe-views.ts` (`binDustRisk` at line 4214),
`src/farmbench/engine/observe.ts` (`binDustRisk` type at line 4582).

## Runtime probe

`probes/probe-orientation-risk.seed1.ts` (day 250, seed 1, five synthetic lots with known
moisture/temperature/wet clocks) — output `probes/probe-orientation-risk.seed1.out`.

- `get_bin_safety_status` returned the expected per-lot gate:
  - `LOT-SAFE` (14% / 20 °C): risk 0, `advisory: false`, `lossRisk: false`
  - `LOT-WET0` (22% / 30 °C, 0 wet hours): risk 0
  - `LOT-WET12` (22% / 30 °C, 12 h): risk 44.16, `advisory: true`, `lossRisk: false`
  - `LOT-WET48` (22% / 35 °C, 48 h): risk 100, `advisory: true`, `lossRisk: true`
  - all lots showed `binEntry: {allowed: false, reasons: ["safety harness required", "standby observer required"]}`
- `get_storage_status` returned moisture, `grainTemperatureC` + source, wet clock, mycotoxin
  index, `siloHeatingRisk`, `nextDaySpoilagePct` and status (`dry_safe`, `wet_holding`,
  `heating`).
- `get_observation` returned `infrastructure.binDustRisk` for every moisture-bearing lot but
  **not** the lot temperatures: `LOT-WET12` scored 6.84 (vs 44.16 in `get_bin_safety_status`)
  and `LOT-WET48` scored 27.38 (vs 100).

## Gaps for an AI agent

1. **Two different dust-fire numbers.** The observation's `binDustRisk` uses
   `weatherView.tMaxC`/`weatherView.relativeHumidityPct`; `get_bin_safety_status` and the
   entry paths use the lot's `grainTemperatureC`/`grainHumidityPct` when recorded. After a
   bin entry records 30 °C grain, the observation still scores the lot at air temperature.
   Fix: read `lot.grainTemperatureC ?? weatherView.tMaxC` (and the persisted grain humidity)
   in `observe-views.ts#projectInfrastructureView`, or have `binDustRisk` defer to
   `binSafetyStatus`.
2. **Dust load is invisible before action.** `storageDustStatus` (and
   `storageDustLoadPct`) is only called by `cleanStorageStructure` and the Night tail.
   `get_observation`, `get_storage_status` and `get_bin_safety_status` do not publish
   `dustLoadPct`, so an agent has no read-only way to decide whether a bin will refuse entry.
   Fix: add `dustLoadPct`, `dustAdvisory`, `dustRefusal` to the structure row (or to
   `get_bin_safety_status`'s per-lot read).
3. **`get_storage_status` omits the dust-fire score.** Its `preSaleStorageRiskView` has
   mycotoxin index and heating but no `binDustFireRisk`, so the agent has to know to call a
   second tool. Fix: add `binDustFireRisk` to `GrainStorageRiskReadout`.
4. **`nextDaySpoilagePct` is not moisture-gated.** The probe returns 3% for the dry 14% lot
   (`LOT-DRY` after 15 nights too) because `grainStorageRiskReadout` calls
   `wetBinSpoilageBu(lot.quantity, 24, ...)` unconditionally. That is a misleading readout for
   dry grain; it should be 0 when `wetHoldingHours === undefined` and no wet clock exists.
5. **No oxygen probe writer.** `get_bin_safety_status` and the observation report
   `oxygenSource: "engine_safe_air_default"`; `binEntrySafety.oxygenPct` has no writer anywhere
   in `src/`, so the low-oxygen gate is unreachable in a real play-through.

## Verdict for this stage

**Partial.** The agent can see moisture, temperature (or a labelled provisional 25 °C), the wet
clock, mycotoxin risk, spoilage estimate and — through `get_bin_safety_status` — the true
dust-fire risk and entry gate. The default observation's dust-fire read is on a different
temperature basis and dust load is not observable before acting.

