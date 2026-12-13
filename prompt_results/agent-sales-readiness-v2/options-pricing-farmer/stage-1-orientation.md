# Stage 1 - Orientation

Can the agent see option contracts, strikes and expiries through an exposed
tool before trading?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Positions tool | `get_options` (`*`, read-only) reports positions with mark, intrinsic, maintenance and call | `src/farmbench/tools/registry/advanced-systems.ts:220-310` |
| Open tool | `open_option` (`*`) with contractId, side, quantity, strike | `src/farmbench/tools/registry/advanced-systems.ts:845-1005` |
| Settle tool | `settle_option` (`*`) | `src/farmbench/tools/registry/advanced-systems.ts:1142-1310` |
| Contract catalog | expiry month/day, strike range, premium pct, margin pct | consumed at `advanced-systems.ts:862-866`, `src/farmbench/engine/options.ts:214-232` |
| Listed series | resolved from the catalog expiry in the current crop year, rolled forward after it passes | `src/farmbench/engine/options.ts:214-232` |
| Design intent | options opened, marked and settled through the public surface | `lat.md/enterprise-economics.md#Options and negotiation` |

## Trace

`get_options` exposes each position's strike, expiry, mark source and the
maintenance percentage/call, and `open_option` reports the listed series plus
the engine premium and days remaining. The agent can therefore inspect
contracts, strikes and expiries before trading. The catalog's option table is
read through the tool context.

## What works

- Positions, strikes, expiries and calls are visible before a trade.
- The listed expiry series is published and enforced.

## What is missing

- There is no option *quote board* (contracts with live premiums by strike)
  before opening; the agent must open to learn the premium, though
  `get_options` shows the catalog floor.

## Fix

Add a read-only `get_option_quotes` that prices each catalog contract at the
current close and a range of strikes without opening a position.

## Evidence class

source-verified.
