# Stage 2 — Risk score

The persona needs `binDustFireRisk` to be a real, actionable number that rises with hot, humid, long-held grain and that an agent can act on. The score is real arithmetic and it is consumed in three places, but it is **not a dust-fire model at all** — it is the mycotoxin index under another name — and it is driven by a default temperature, no humidity, and three mutually inconsistent thresholds.

## What works

- `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:411-431`) is a bounded 0–100 index: `wetness = max(0, moisturePct − 14)`, `warmth = max(0, grainTemperatureC − 10)`, `index = wetness · warmth · storageHours · 0.002`, clamped to `[0,100]`. Hotter and wetter grain and longer storage strictly increase it. [[lat.md/crop-operations#Hauling and storage]]
- `binDustFireRisk` (`bin-entry.ts:36-46`) feeds that index with `lot.moisturePct ?? 14`, a supplied `grainTemperatureC`, and `lot.wetHoldingHours ?? 0`, returning 0 for a missing lot. It is a real function with real consequences, not a stub.
- The score is **read in production** in three places: the `bin_entry` tool (`registry/operations.ts:484-488`), `sell_spot` (`registry/markets.ts:428-436`) and `settle_elevator` (`registry/logistics.ts:711-717`). It is also exported through the public barrel (`public/engine.ts:629`, `:317` for `binEntryAllowed`).
- The math is validated by a seeded unit test: a 25 %-moisture lot with 2,000 wet-holding hours at 30 °C yields a risk > 60, sets `smoke_damaged`, and emits `BIN_DUST_FIRE_LOSS` (`tests/unit/runner/caveat-fixes.test.ts:164-177`). `mycotoxinRiskIndex(14,10,100) === 0` and `mycotoxinRiskIndex(20,30,100) > 0` (`tests/unit/engine/extended-systems-acceptance.test.ts:755-756`).

## What is broken or missing for an AI agent

- **Dust-fire and mycotoxin are one formula.** `binDustFireRisk` simply calls `mycotoxinRiskIndex` (`bin-entry.ts:41-45`); there is no separate ignition/dust-explosion curve. The bin tool description promises a distinct "dust/fire risk readout" (`operations.ts:458-459`) that does not exist as an independent model.
- **No temperature or humidity state.** The caller's `grainTemperatureC` defaults to 20 °C (`operations.ts:484-487`); the sale paths hardcode 20 °C (`registry/markets.ts:430`, `registry/logistics.ts:713`) and the Night tick hardcodes 25 °C (`market-system.ts:198-200`). `mycotoxinRiskIndex` has no humidity parameter even though the audit lens is "hot *humid* grain". A caller can lower the reported risk simply by omitting `grainTemperatureC`.
- **Three incompatible thresholds.** `bin_entry` prints an advisory at `dustFireRiskIndex > 40` (`operations.ts:538-542`), `recordBinEntry` only debits above `BIN_DUST_FIRE_LOSS_THRESHOLD = 60` (`bin-entry.ts:30,87-92`), and both sale paths regrade to `sample` at `>= 50` (`registry/markets.ts:433`, `registry/logistics.ts:716`). An agent told "risk elevated" at 41 can still enter with zero loss, yet the same lot would dock 15 % at sale — no single actionable boundary is published to the tool surface.
- **Missing data silently looks safe.** `lot.moisturePct ?? 14` and `lot.wetHoldingHours ?? 0` (`bin-entry.ts:42-44`) mean a lot whose moisture or wet hours were never recorded scores 0. `store_grain` only seeds `wetHoldingHours` for lots *above* a profile's safe-moisture maximum (`registry/storage.ts:1250-1285`), so a large share of ordinary dry lots can never acquire a nonzero score even if held for months.
- **No pre-computation view for the agent** (see [stage 1](stage-1-orientation.md)): the score is only returned as a side effect of the entry tool, so it cannot be used for planning.

## How to fix

1. Store `grainTemperatureC` and `relativeHumidityPct` on the lot/structure seam (populated from weather + `aerationEquilibriumMoisturePct`, `drying.ts:371-386`) and pass them to `binDustFireRisk` and `mycotoxinRiskIndex` instead of 20/25 °C defaults; add humidity as an explicit factor in both helpers.
2. Introduce one published risk scale with a single `BIN_DUST_FIRE_ADVISORY_THRESHOLD` and `BIN_DUST_FIRE_LOSS_THRESHOLD` used by the advisory note, the loss gate and the sale dock; remove the local `40` and `>= 50` literals in `operations.ts:538` and `registry/markets.ts:433` / `registry/logistics.ts:716`.
3. Separate dust/fire risk (moisture + fines/dust + temperature + oxygen) from mycotoxin risk (moisture + humidity + temperature + time) so the two tools model different hazards, and keep both as explicit fields in a read-only bin-status tool.
4. Replace `?? 14` / `?? 0` with an explicit `riskUnavailable` state surfaced to the agent, so missing probes are not mistaken for safety.

## Evidence

Source-verified: `drying.ts:371-386,411-431`; `bin-entry.ts:30,36-46,87-92`; `operations.ts:458-459,484-488,538-542`; `registry/markets.ts:428-436`; `registry/logistics.ts:711-717`; `market-system.ts:198-200`; `registry/storage.ts:1250-1285`; `public/engine.ts:317,629`; `tests/unit/runner/caveat-fixes.test.ts:164-177`; `tests/unit/engine/extended-systems-acceptance.test.ts:755-756`. Runtime probe unavailable (environment EIO), see folder README.
