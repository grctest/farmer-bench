# Verification - options-pricing farmer

## Fixed evidence setup

- Seed 1 (`--seed 1`), current ruleset, standard opening scenario, horizon
  365 days. Runtime **not re-probed**: this batch is source-only, so no
  dispatcher probe, app run or live model provider was used.

## Verified in source

- `optionCatalogPremiumCentsPerUnit` is the flat floor
  (`src/farmbench/engine/options.ts:50-64`); `quoteOptionPremiumCents` adds
  intrinsic plus sqrt-of-time value (`:66-122`); `optionPremiumCentsPerUnit`
  routes to it only when underlying and days are supplied (`:138-164`).
- `openOptionPosition` always supplies them (`:233-296`); the tool passes the
  engine close and standing (`src/farmbench/tools/registry/advanced-systems.ts:930-1005`).
- `optionTimeValueCents` uses `sqrt(remaining/totalDays)` (`options.ts:318-352`);
  `optionMarkValueCents` (`:354-365`); `optionNightMark` (`:382-403`).
- Night marking and margin calls (`src/farmbench/engine/market-system.ts:2089-2175`);
  expiry auto-settlement (`src/farmbench/engine/financial-lifecycle.ts:78-140`).
- `open_option`/`settle_option` post cash and echo caller marks
  (`advanced-systems.ts:1018-1305`).
- `lat` knowledge-graph CLI/search was unavailable in this environment (no
  index/embedding key), so grounding is direct source reading plus the
  non-test `lat.md` docs listed in the prompt.

## Could not verify

- The 365-day option P&L at seed 1 (needs the harness).
- Whether a short call can overdraw cash in a real run (the unconditional
  posting is source-verified; the resulting balance depends on the season).

## Commands / queries used

- `grep -rn "optionPremiumCentsPerUnit|optionTimeValueCents|optionMarkValueCents|optionMarginCallCents|settleOptionPosition" src`
- `grep -rn "postOptionMarginCalls|markOptionsToMarket|settleExpiredOptions" src`
- Direct reads of `options.ts`, `market-system.ts`, `financial-lifecycle.ts`,
  `advanced-systems.ts`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.
