# Verification - cheese line

## What was done

Source-only audit of the `cheese` value-added line in `/workspace/farmer-bench`. No dispatcher probe, no `bun test`, no full check chain, no live model provider. Nothing was modified outside this target folder.

## Persona and evidence setup

| Item | Value |
|---|---|
| Seed | `farmbench-processing-audit-2026` (declared for any future probe; no run in this audit) |
| Ruleset | default `standard` |
| Opening scenario | `standard` single-enterprise farm, cheese line owned, one raw milk lot on hand |
| Horizon | one 365-day crop year (Year 0, days 1-365, four phases/day) |

Because the audit is source-only, the persona is a declared frame, not an executed run. No seed-dependent outcome is claimed.

## Evidence classes used

- **source-verified** - read directly from current source in this workspace.
- **committed-artifact** - committed tests/docs read but not executed (e.g. `tests/unit/engine/value-added-processing.test.ts`).
- **runtime-probed** - none.
- **historical** - prior reports, used only for context and never to establish current status.

## Files and symbols examined

- Engine: `value-added-processing.ts` (all 1,215 lines), `postharvest.ts` (profile table, `processHarvestLot`, Night passes, disposal), `market-sale-paths.ts` (`settledLotPriceCents`, grade table forwarding), `grade-discounts.ts`, `markets.ts` (`sellSpotLot`), `market-system.ts` (finished-good gate in the sale-ticket path), `community.ts` (gate), `scoring.ts` (`computeNav` structures bucket), `tick.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `labor-system.ts` (Night caller), `observe-alerts.ts` (value-added alerts/observation), `food-safety.ts` (`matchingWithdrawalActive`, `traceabilityComplete`, `lotSourceHerdIds`), `dairy-operations.ts` (milk pricing), `direct-channels.ts`.
- Tools: `tools/registry/value-added-processing.ts` (all entries), `tools/registry/market-channels.ts` (`sell_direct`), `tools/registry/markets.ts` (`sell_product`, `sellFinishedGoodLot`), `tools/registry.ts` (`availableToolsForState`, `LIVESTOCK_ONLY_TOOLS`, `PLACEHOLDER_TOOL_NAMES`), `tools/input-schema-fallbacks.ts` (`process_value_added_batch: ['packaged']`, `COMMON_TOOL_ARG_KEYS`).
- Catalog data: `products/livestock.json` (milk 42c/lb), `crops/potato.json` (1,200c/cwt).
- Docs: `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`.
- Committed tests read (not run): `tests/unit/engine/value-added-processing.test.ts`, `tests/unit/engine/enh-flower-night-notices.test.ts`.

## Stale premises checked and corrected

1. **"PROCESSING_LINES/POSTHARVEST_LINES load cheese"** - only `PROCESSING_LINES` does; cheese is not a post-harvest line (`postharvest.ts:45-102`).
2. **"integer kilograms"** - the minted lot is kg with millesimal fractions (`value-added-processing.ts:839`); this is the documented contract for continuous mass (`lat.md/crop-operations.md:100`).
3. **"the packaged shelf-life bonus is unreachable from its tool (VF4)"** - not reproducible: `packaged` is admitted by the schema (`input-schema-fallbacks.ts:249`) and read by the handler (`tools/registry/value-added-processing.ts:131`), adding 7 days (`value-added-processing.ts:903-904`).
4. **Pending-expiry deadline year rollover** - current `valueAddedAlerts` wraps the deadline ordinal into a valid crop-year day (`observe-alerts.ts:2158-2172`); no defect found.

## Environment limitations

None encountered. No path returned EIO during this audit.

## What could not be established

- Whether a fixed-seed 365-day dispatcher run reaches a terminal state without harness faults (would require an authorised probe).
- Actual realized milk supply, dairy herd capacity and sale channel availability in a run.
- Any claim that depends on executed randomness (event timing, market prices).
