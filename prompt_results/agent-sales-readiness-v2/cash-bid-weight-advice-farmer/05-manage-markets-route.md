# 05 · Manage-markets route — `action=bid` / `action=weight` exist and return real state?

**Verdict: PASS for existence and honesty; reads return computed values, by design no mutation** `[source-verified]`

## Route wiring

- Tool `manage_markets`, domain `markets`, phase `M/A/E`, order 114
  (`src/farmbench/tools/registry/market-rhythm.ts:20-29`); spread into
  `TOOL_REGISTRY` (`tools/registry.ts:81,137`) alongside — not instead of — the
  legacy `marketsToolEntries` (`tools/registry.ts:82,167`), which owns
  `sell_spot` (via `sellSpotToolEntries`), `place_limit_order`, forwards, futures.
  Note: two entries share the tool name `manage_markets`? No — the markets
  registry entry for rhythm is the *only* `manage_markets`; legacy markets tools
  have distinct names (`place_limit_order` at `tools/registry/markets.ts:329`).
- Dispatch is a switch on `action`/`verb` (`market-rhythm.ts:36-99`): unknown
  action → `VALIDATION_ERROR` with the echoed action (fail-closed, state returned).

## Actions

| action | returns | mutates |
|--------|---------|---------|
| `enable` | `{enabled: true}` | stamps `marketRhythm` seam (:40-45) |
| `calendar` | `MARKET_REPORTS` + alert ids (:46-54) | no |
| `bid` | `{crop, bidCents}` from live close ±2% (:55-62) | no |
| `weight` | `{species, weightKg, cls, advice, targetKg}` (:63-96) | no |

Species aliases (`feedlot|beef_cow_calf|dairy_cow → cattle`, `swine|pig → hog`)
are normalised with `requestedSpecies` echoed when remapped (:88-91); unknown
species → `VALIDATION_ERROR` (:76-82). `bid` with an unquoted crop returns
`bidCents: null` (inherited from `cashBidCents`, `engine/market-rhythm.ts:142-143`)
under code `OK` — acceptable but indistinguishable from a missing crop arg.

## Assessment

The routes are real, seeded, and state-derived — not notification stubs. The
defect is not here; it is downstream (signals bind to nothing, stage 04/F-02)
and in payload poverty (stage 01/F-04). Tool phase `M/A/E` means bids/weights
cannot be read at Night — harmless, since sales settle at/before evening close
or at the Night limit pass which needs no read.
