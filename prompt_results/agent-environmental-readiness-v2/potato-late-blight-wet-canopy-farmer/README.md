# Prompt: The potato late-blight wet-canopy farmer

Audit report for `prompts/environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md`.
Re-derived from current source and fixed-seed dispatcher probes on 2026-12-29.

## Verdict

**READY — the weather → blight pressure → quality → price chain runs end to end on
both whole-field and zoned potato stands, including the default zoned `F-001`:
wet-canopy telemetry and persisted blight pressure are exposed, a timely fungicide or
a resistant variety changes persisted pressure, and the zoned harvest settles the
protectant timing factor into lot value.**

- Technical support: every cited anchor resolves against current `src/`. Pressure,
  quality, cure, grade, settlement and zoned-harvest parity all have live callers.
- Runtime support: `runtime-probed` on seed 1 through the public dispatcher
  (`plant_field`, `get_field_status`, `get_observation`, `sign_marketing_contract`,
  `sell_direct`) plus the real Night agronomy pass and harvest settlement.
- Economic result: on seed 1, a high-blight (0.8) whole-field potato lot that received
  an in-window fungicide earned **+2,587,200 c ($25,872)** more than the same lot with
  no fungicide, and a low-blight (0.1) lot earned **+3,706,560 c ($37,065.60)** more.
- Resolved gaps: the zoned Night pass now persists `field.cropQuality.blightPressure`,
  publishes `leafWetnessHours` / `infectionPressure` / `blightPressure` per zone,
  applies fungicide suppression and variety resistance in `potatoBlightPressure`,
  adds the potato protectant-timing branch to `settleZonedHarvest`, registers the
  sale-refusal codes, labels direct root sales in `cwt`, and publishes pest alerts
  for zone stands. See `findings-and-fixes.md` implementation status.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed dispatcher / engine probes; outputs stored in `probes/` | stages 1–5 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md) — wet-canopy, prior-potato history and blight readouts
- [02-pressure.md](02-pressure.md) — `potatoBlightPressure` from wet days and rotation memory
- [03-intervention.md](03-intervention.md) — spray / variety vs persisted pressure and timing
- [04-quality.md](04-quality.md) — `potatoBlightQuality`, timing adjustment, cure and grade
- [05-profit.md](05-profit.md) — settlement once and fixed-seed counterfactual
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor and probe verification

## Key probes (fixed seed 1)

| Probe | Purpose | Output |
|---|---|---|
| `probes/probe-orientation-pressure.seed1.ts` | 365-day weather calendar, rotation-memory effect, Night persistence, `get_field_status` + `get_observation` on zoned vs whole-field arms | `probes/probe-orientation-pressure.seed1.out` |
| `probes/probe-intervention.seed1.ts` | spray vs persisted pressure / infection pressure, protectant window, zoned `settleZonedHarvest` vs whole-field timing | `probes/probe-intervention.seed1.out` |
| `probes/probe-quality-profit.seed1.ts` | harvest grade/value via `applyHarvestCompletion` then `sell_direct` on three blight arms | `probes/probe-quality-profit.seed1.out` |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| 1 | High | Zoned fields (the default `F-001`) never persist `field.cropQuality.blightPressure`, so `get_field_status`, `get_observation.cureForecast`, and harvest never read weather-driven blight pressure |
| 2 | High | `settleZonedHarvest` has no potato branch: a timely protectant spray never reaches the timing adjustment or grade ceiling on the default zoned field |
| 3 | Medium-High | A fungicide reduces generic `infectionPressure` but never changes persisted `blightPressure`; `potatoBlightQuality(blightPressure)` still taxes daily quality for the whole season |
| 4 | Medium | No resistant potato variety exists (`potato_russet_standard` only); `potatoBlightPressure` accepts no variety input |
| 5 | Medium | Sale refusal returns unregistered code `NO_CONTRACT` (dispatcher maps it to `HARNESS_ERROR`) and points at `sign_forward_contract`, which is not a registered tool (`sign_marketing_contract` is) |
| 6 | Low | `direct_local` sells a `cwt` potato lot while reporting `channelUnit: "bu"` / `saleUnit: "bu"` |
| 7 | Low | `pestForecastAlerts` / `pestObservationAlerts` skip zoned fields because they read only `field.cropStand` |

## Method

- Read the required docs only: `README.md`, `lat.md/crops.md` (`Yield and harvest`,
  `Crop quality and rotation memory`), `lat.md/precision-agronomy.md` (`Pest pressure`),
  `lat.md/weather.md` (`Daily weather`). No `plans/`, `deferred/`, `lat.md/tests/**`,
  or `lat.md/.cache/**` content was read.
- Verified every `src/...#symbol` anchor cited in section 4 of the prompt and the
  post-remediation symbol list (`verification.md`).
- Ran three fixed-seed probes on seed 1; every stage claim marked `runtime-probed`
  cites a stored output under `probes/`.
