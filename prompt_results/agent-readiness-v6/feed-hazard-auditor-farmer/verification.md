# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening; detail `individual` by default.
- Runtime probing: **none**.

## What was checked
- `feedHazardLotNotice` (116-139) and `feedSafetyAssay` (468) in `src/farmbench/engine/livestock-depth.ts`.
- `FEED_HAZARD_LOT` references across `src/` (only livestock-depth).
- `TOOL_ARG_KEYS_BY_NAME` search for `allowHazard`/`allowIncompleteRation`/`rationPolicy` (none) vs handler reads (`registry-livestock.ts:650-660, 730, 750`).
- `manage_feed_safety` registration: description (`livestock.ts:97`), follow-up dispatch (`registry-livestock-followups.ts:1609`), enabling references (`observe.ts:541`, `registry-livestock.ts:744`).
- `mix_tmr` entry at `src/farmbench/tools/registry/inputs.ts:51.1`.
- `assessFeedHazard` (375) and hazard callers `feedHazard`/`feedHazardHealthFactor`/`feedHazardTrigger`.

## Evidence classes
- source-verified: all claims.
- historical: F1-F4 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. The inverted-entry claim is from reading the disposal branch's posting directions; it was not runtime-confirmed. Economic viability not concluded.
