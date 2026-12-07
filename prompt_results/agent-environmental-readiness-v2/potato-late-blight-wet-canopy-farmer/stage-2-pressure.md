# Stage 2 — Pressure

Does `potatoBlightPressure` derive pressure from seeded mild wet days and
rotation memory?

## Evidence matrix

| Input | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| tMin/tMax temperature envelope | Yes | `src/farmbench/engine/crop-quality.ts:73-82` | source-verified |
| Precip moisture term | Yes | `crop-quality.ts:83` | source-verified |
| Stage canopy weight | Yes | `crop-quality.ts:84-92` | source-verified |
| Prior potato seasons (rotation memory) | Yes | `crop-quality.ts:93-96`, `agronomy.ts:1493-1495` | source-verified |
| Live caller | Yes, Night agronomy | `agronomy.ts:1485-1497`, `:1511-1514` | source-verified |
| Cumulative season pressure | No (per-night instantaneous) | `agronomy.ts:1511-1514` overwrites | source-verified |

## Per-stage trace

- **Tool/schema:** no direct tool; engine-driven.
- **Registration/availability:** agronomy is a registered tick system.
- **Handler:** `potatoBlightPressure` pure function.
- **Engine mutation:** `field.cropQuality = fieldCropQuality('potato', pressure)`
  at Night only (`agronomy.ts:1511-1514`).
- **Scheduler/Night caller:** `createAgronomySystem` (`agronomy.ts:1209`).
- **Persisted state/invariants:** unit interval asserted
  (`invariants-sensing-marketing-water.ts:152-153`).
- **Observation/alert:** stage 1 paths.
- **Ledger/NAV:** none.
- **Source symbol:** `potatoBlightPressure`
  (`src/farmbench/engine/crop-quality.ts:63`).
- **Evidence class:** source-verified.

## Assessment

The pressure formula is genuinely live and derives from seeded weather (via
`weatherForRunDay`) plus rotation memory from `field.fieldHistory`. It is
weather-driven, not a caller-supplied label. One caveat: the value is
recomputed and overwritten each Night, so a single mild wet night can spike
pressure and the next dry night erases it; there is no accumulation of
wet-canopy days across the season (FB-PLB-02).
