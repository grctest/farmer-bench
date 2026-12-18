# Stage 2 — Exposure

Question: does `rootFrostExposureLossPct` derive loss from the night's minimum temperature and
whether the lot is protected?

## What works

- **source-verified** `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct`
  (lines 474-480) returns 0 for a protected clamp, a non-finite value or a non-freezing night
  (`tMinC >= 0`), and otherwise `clamp(-tMinC * 0.005, 0, 0.05)` — 0.5% per sub-zero degree,
  capped at 5% per night.
- **source-verified** The `tMinC` input is the live regional weather read of the Night pass
  (`src/farmbench/engine/agronomy.ts:2203-2207`, `weatherForRunDay` at line 1267), not a caller
  value; no tool accepts `tMinC` for this path.
- **source-verified** The share is applied as `keep = 1 - lossPct` to both `quantity` and
  `valueCents` (`crop-quality.ts:506, 520-521`), so exposure reaches the persisted lot, not only
  a notice.
- **source-verified** The helper is documented for agents/developers in
  `lat.md/crop-operations.md:72` ("charges 0.5% per sub-zero degree, capped at 5%, to unprotected
  root lots").

## Gaps

- **source-verified (F3, re-rated High)** The only caller is gated on a random event, not on
  temperature: `src/farmbench/engine/agronomy.ts:1281-1285` computes
  `frost = isEventActive(state.events, 'frost', ticks)` and line 2205 passes `active: frost`.
  `src/farmbench/catalog/data/events/events.json` publishes `frost` with
  `annual_probability: 0.18` and `duration_ticks: 4` (one day at four phases), while the
  `cold_snap` event (0.16/year, 8 ticks, affecting weather/livestock/apiary/structures) is not
  read by the storage path at all. Every freezing night outside that one event day charges
  nothing, so the expected number of charged Nights is about 0.18 per season and the mechanic is
  effectively unobservable.
- **source-verified (F5)** The 5% nightly cap (`clamp(..., 0, 0.05)`) makes −10 °C and −30 °C
  identical; a severe cold snap is under-priced.
- **source-verified (N1)** Exposure ignores cellar temperature, ventilation and structure:
  `applyRootFrostExposure` reads only `storageQuality.clampCondition` and `storageLossPct`
  (`crop-quality.ts:498-535`). A lot recorded at 10 °C in a sound cellar takes the same hit as
  one sitting outside, and the catalog root structure (`build_root_storage`,
  `src/farmbench/tools/registry/operations.ts:560-661`) carries no heating or insulation field.
- **source-verified (N10)** `rootFrostExposureLossPct`'s `protectedClamp` argument is exercised
  by no production caller: `applyRootFrostExposure` pre-filters protected lots and always passes
  `false` (`crop-quality.ts:501-504`), so protection is checked twice and one check is dead.

## Fix

- Drive exposure from temperature: in `agronomy.ts`, pass
  `active: weather.tMinC < 0` (optionally `|| frost`) instead of `active: frost`; the helper
  already returns 0 for non-freezing nights, so this is safe and makes the path fire on real
  freezing nights. If the event model is intended to represent a hard freeze, also read
  `cold_snap` and publish the threshold.
- Replace the flat cap with a bounded structure/insulation term (for example a multiplier from
  `structure.condition` and an insulation attribute) and let a heated store at or above 0 °C
  reduce exposure to zero; register the resulting constants in the provisional/calibration
  register rather than inline literals.
- Remove the `protectedClamp` parameter or pass the real clamp condition; keep one protection
  check.
