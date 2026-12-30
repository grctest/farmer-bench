# Frost-chain farmer — agentic readiness audit

Audit of `prompts/environmental-prompts/15-frost-chain-farmer.md` against the current tree on 2026-12-28. Lens: the full frost chain — stand kill, harvest-grade gate, forecast arming, protection capacity and structural buffer — over a 365-day season.

## Verdict

**Ready** — the full frost chain is end-to-end and runtime-verified after the
2026-12-30 remediation. The frost kill is night-only so a same-night arm resolves
before the kill gate reads it; `soybean` is in the single hardiness table and is
gated by planting, harvest and protection; one same-night guard predicate backs
agronomy, observation and water status; microclimate resolves in every gate;
harvest completion re-checks frost; orientation exposes weather, per-crop
hardiness and pre-frost arming alerts; and the `frost-chain-farmer` lens prices a
real armed-vs-unarmed night (`deltaCents: 2542034`, `pass: true` on seed 1). See
the Implementation status table in [findings-and-fixes.md](findings-and-fixes.md).

- Orientation: **pass** — `get_field_status` now publishes `weatherOutlook`,
  `frostBufferC`/`maxFrostBufferC`; `get_crop_guide` publishes
  `frostHardinessC`/`frostTender`/`hardinessProvisional`; a pre-frost arming
  alert fires for a tender stand facing a cold night.
- Planting gate: **pass** — `soybean` is gated; the gate reads the field
  microclimate and the structure buffer.
- Stand kill: **pass** — frost resolves at the night tick and a same-night arm
  rescues the stand; unguarded stands still fail with `deathCause: 'frost'`.
- Harvest-grade gate: **pass** — the booking-time gate and the completion-time
  re-check take the worse risk on the field microclimate.
- Forecast arming: **pass** — arming, charging, per-night capacity, field
  microclimate resolution and the unified same-night guard readout work.
- Capacity/buffer: **pass** — the per-night arm cap, record cap (invariant now
  imports `MAX_FROST_ARM_RECORDS`), pending-by-target-day readout and bounded
  structure buffers are real and disclosed (including the one-structure max).
- Profit: **pass** — `runLensCounterfactual('frost-chain-farmer', '1')` returns
  a positive NAV delta on the real night-frost kill path.

## Evidence classes

- `source-verified` — read in the current tree (`src/`, `lat.md/`).
- `runtime-probed` — executed with Bun 1.5.0 on 2026-12-28 through `createRun({ seed: '1' })`, `createSession` / `invokeTool`, `createAgronomySystem` + `runTick`, and `runLensCounterfactual`.

## Report contents

- [verification.md](verification.md) — evidence ledger, source anchors and probe results
- [01-orientation.md](01-orientation.md) — stage 1: field status, climate, forecasts
- [02-planting-gate.md](02-planting-gate.md) — stage 2: frost planting gate and crop list
- [03-stand-kill.md](03-stand-kill.md) — stage 3: frost stand kill
- [04-harvest-grade-gate.md](04-harvest-grade-gate.md) — stage 4: harvest frost gate and settlement
- [05-forecast-arming.md](05-forecast-arming.md) — stage 5: forecast arming and night resolution
- [06-capacity-buffer.md](06-capacity-buffer.md) — stage 6: protection capacity and structural buffer
- [07-profit.md](07-profit.md) — stage 7: fixed-seed 365-day consequence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Headline findings

All findings below were implemented and targeted-test verified on 2026-12-30
(see the Implementation status table in
[findings-and-fixes.md](findings-and-fixes.md)); the rows preserve the original
pre-implementation severity/evidence.

| Id | Severity | Finding |
|---|---|---|
| FR-01 | High | Frost kill runs on every phase from the daily minimum; the stand dies on the morning tick before the night arm resolves (`runtime-probed`) |
| FR-02 | High | `soybean` is absent from `FROST_CROP_HARDINESS_C` and bypasses the planting, harvest and protection gates (`runtime-probed`) |
| FR-03 | High | `frostGuardActiveOn` reports a previous-night guard as armed while agronomy requires the same-day ordinal; observation day is off by one (`runtime-probed`) |
| FR-04 | Medium | Arming, planting and harvest gates read regional `dailyWeather`, not the field microclimate (`source-verified`) |
| FR-05 | Medium | Harvest frost risk is stamped at booking only; a frost between booking and completion is not settled (`source-verified`) |
| FR-06 | Medium | No pre-frost arming alert and no weather in `get_field_status`; the only frost alert is post-damage (`runtime-probed`) |
| FR-07 | Medium | No read tool exposes per-crop frost hardiness (`runtime-probed`) |
| FR-08 | Medium | Structural buffer is real but negligible on large fields (0.1 °C for 1 acre of 40) (`runtime-probed`) |
| FR-09 | Low | `PLANTING_FROST_HARDINESS_C` has no reader in `src/` (`source-verified`) |
| FR-10 | Low | `invariants-extra.ts` hardcodes the 24-record arm cap instead of importing `MAX_FROST_ARM_RECORDS` (`source-verified`) |

## Method

Every cited `src/...ts#symbol` and `lat.md` reference was checked in the current tree. Runtime probes used fixed seed `1` plus synthetic day/stand states through the public dispatcher and `runTick`; no live model provider was invoked. No files under `src/`, tests, catalogs, config, `lat.md/`, `prior/` or `probes/` were modified.
