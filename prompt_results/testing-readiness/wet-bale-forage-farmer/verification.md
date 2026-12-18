# Verification - wet-bale forage farmer

## Read

- All non-test `lat.md/*.md` docs (especially `crops`, `crop-operations`,
  `environmental-systems`, `weather`, `scoring`, `invariants`) and root
  `README.md`.
- `src/farmbench/engine/forage.ts` (baling, curing, Night spoilage/combustion,
  sale block, budget closure), `forage-constants.ts`, `crop-quality.ts`
  (`advanceStoredCropQuality`), `agronomy.ts` (Night call site),
  `labor-system.ts` (Night pass wiring), `storage-logistics.ts`
  (`consumeInventoryQuantity`), `weather.ts` (`dailyWeather` via
  `advanceCuring`), `scoring.ts` (inventory NAV bucket).

## Runtime probes

Environment: Bun 1.4.5, `/workspace/farmer-bench`. No forage baling probe was
run: a bale requires a matching standing forage stand or measured pasture
biomass plus cut/rake/bale work orders, which is a multi-day setup rather than a
cheap probe. The storage physics are therefore **source-verified** only; the
forage Night pass is confirmed wired at `src/farmbench/engine/labor-system.ts:536`.

## Not probed

- Monthly loss, combustion, quality decay and the sale block at runtime.
- No test suite was run, per the brief.
