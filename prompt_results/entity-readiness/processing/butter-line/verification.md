# Verification - butter line

## What was done

Source-only audit of the `butter` value-added line in `/workspace/farmer-bench`. No dispatcher probe, no `bun test`, no full check chain, no live model provider. Nothing was modified outside this target folder.

## Persona and evidence setup

| Item | Value |
|---|---|
| Seed | `farmbench-processing-audit-2026` (declared; not executed) |
| Ruleset | default `standard` |
| Opening scenario | `standard` single-enterprise farm, butter line owned, one raw milk lot on hand |
| Horizon | one 365-day crop year (Year 0, days 1-365, four phases/day) |

The persona is a declared frame for a source-only audit; no seed-dependent outcome is claimed.

## Evidence classes

**source-verified** from current source; **committed-artifact** from committed tests/docs read but not run; **runtime-probed** none; **historical** prior reports for context only.

## Files and symbols examined

- `value-added-processing.ts` (profile `:70-82`, build `:647-721`, process `:724-1019`, Night `:1029-1138`, gates `:207-215`, `:533-574`, disposal `:1141-1215`, constants `:289-300`, `:404`).
- `postharvest.ts` (profiles, `processHarvestLot`, `advancePostharvestNight`, disposal).
- `market-channels.ts` (`sell_direct`), `markets.ts` (`sell_product`, `sellSpotLot`), `market-sale-paths.ts` (`settledLotPriceCents`), `grade-discounts.ts`, `market-system.ts`, `community.ts`, `markets-specialty.ts`.
- `scoring.ts` (structures bucket), `tick.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `labor-system.ts` (Night caller), `observe-alerts.ts`, `observe.ts`, `food-safety.ts`, `direct-channels.ts`, `dairy-operations.ts`.
- `tools/registry/value-added-processing.ts`, `tools/registry/market-channels.ts`, `tools/registry/markets.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`.
- Catalog: `products/livestock.json` (milk 42c/lb).
- Docs: `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`.
- Tests read, not run: `tests/unit/engine/value-added-processing.test.ts`, `tests/unit/engine/enh-flower-night-notices.test.ts`.

## Stale premises checked and corrected

1. `POSTHARVEST_LINES` does not load `butter`; only `PROCESSING_LINES` does.
2. The minted lot is fractional kg (3 decimals), not integer kilograms - the documented continuous-mass contract.
3. The "packaged bonus unreachable (VF4)" caveat is not reproducible: `packaged` is schema-admitted (`input-schema-fallbacks.ts:249`) and handler-read (`tools/registry/value-added-processing.ts:131`).
4. The pending-expiry deadline year-rollover concern does not reproduce: `observe-alerts.ts:2158-2172` wraps the ordinal into a valid crop-year day.

## Environment limitations

None. No path returned EIO.

## What could not be established

- Fixed-seed 365-day dispatcher behaviour and terminal state (would need an authorised probe).
- Actual milk supply, herd capacity and channel availability.
- Any executed-randomness outcome.
