# Stage 2 — Exposure

## Question

Does `rootFrostExposureLossPct` derive loss from the night's minimum temperature and whether the lot is protected?

## What the code does

- `src/farmbench/engine/crop-quality.ts:496` — `rootFrostExposureLossPct(tMinC, protectedClamp)`:

  ```ts
  if (protectedClamp || !Number.isFinite(tMinC) || tMinC >= 0) return 0;
  return clamp(-tMinC * 0.005, 0, 0.05);
  ```

  Linear 0.5% per sub-zero degree, capped at 5% at −10 °C. Non-finite and ≥ 0 °C nights return exactly 0.
  Protected clamps return exactly 0.
- `src/farmbench/engine/crop-quality.ts:505` — `applyRootFrostExposure` already skips
  `quality.clampCondition === 'protected'` and lots without `storageQuality`; it calls the helper with
  `protectedClamp: false` only after that filter, so the two gates agree.
- `src/farmbench/engine/crop-quality.ts:1245` — `rootCellarConditionMultiplier` is the warm/dry holding
  multiplier consumed by the Night decay sweep (`advanceStoredCropQuality`, `crop-quality.ts:1544`).
- `src/farmbench/engine/observe-alerts.ts:5607` maps `ROOT_FROST_EXPOSURE` to `configure_root_store`.

## Runtime probe (root frost helper, seed 1)

`rootFrostExposureLossPct` table produced by the fixed-seed probe:

| `tMinC` | unprotected | protected |
|---|---|---|
| −8 | 0.04 | 0 |
| −5 | 0.025 | 0 |
| −3 | 0.015 | 0 |
| −1 | 0.005 | 0 |
| 0 | 0 | 0 |
| 3 | 0 | 0 |

`rootCellarConditionMultiplier` table:

| temperature °C | RH % | multiplier |
|---|---|---|
| 7 | 92 | 1.00 |
| 20 | 92 | 2.20 |
| 2 | 92 | 1.08 |
| 7 | 60 | 1.60 |
| (absent) | (absent) | 1.00 |

## Verdict

**Pass as coded.** The helper is pure, deterministic, bounded and correctly keyed on the night minimum and
the protected flag. The multiplier behaviour matches the published 4–10 °C / 90–95% RH band.

Two boundaries worth noting:

- The multiplier is only applied to **potato** lots (`isPotatoRoot` in `crop-quality.ts:1527-1551`). Sugar-beet lots
  read `holdingTempC`/`holdingRhPct` but the Night sweep returns `cellarMultiplier = 1`; the catalog
  `sugar_beet` profile also has `safe_storage_temperature_c: null`, so `configure_root_store` reports no band.
  This matches the tool description ("the Night pass accelerates potato rot outside the catalog 4-10 C / 90-95%
  RH band") but leaves the sugar-beet half of the lens with no temperature response.
- The exposure helper is only ever called from the Night path
  (`src/farmbench/engine/agronomy.ts:2409`); there is no read-only "what would tonight cost me" query a
  text agent could use to decide to protect a clamp.

## Fix

- Export `ROOT_FROST_THRESHOLD_C = 0` and a `rootFrostExposurePreview(tMinC, clampCondition)` wrapper from
  `src/farmbench/engine/crop-quality.ts` and publish it in the observation (see
  [01-orientation.md](01-orientation.md)).
- If sugar beet is meant to share the lens, add `safe_storage_temperature_c` /
  `safe_storage_relative_humidity_pct` to its `src/farmbench/catalog/data/grain-handling.json` profile and drop
  the `isPotatoRoot` restriction at `crop-quality.ts:1527`.

