# Stage 6 — Manure overlap

**Verdict:** Not verifiable (reachability-limited). **Evidence class:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `tools/registry/manure.ts#manureToolEntries` (`apply_manure`, phase `*`) | one entry | source-verified |
| Reachable | opening-scope dependent | not probed | not re-probed |
| Executed | `engine/manure-application.ts#calculateManureNutrients:456` | live helper | source-verified |
| Effective | `#manureIncorporationTiming`, `#manureVolatilizationLossFraction` | pool/compliance records | source-verified |
| Observable | `observe.ts` compliance records | visible | source-verified |
| Settled | compliance record + ledger | source-verified |
| Repeatable | n/a (not probed) | not re-probed |

## Complete trace

`apply_manure` traces species/profile units into `calculateManureNutrients`, with incorporation/volatilization, setbacks and winter flags; compliance records and soil pools are persisted. The MRTN read tool reports manure only as `manurePoolLbNPerAcre` with `appliedToBand:false` (`observe.ts:834-845`), so no double-count is posted through that path. Whether the recorded opening exposes manure/livestock prerequisites was not runtime-probed; no livestock enterprise was added. No new finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
