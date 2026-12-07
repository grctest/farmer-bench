# Stage 6 — Sale decision

Gate: **Not functional for most spikes** (High).

Can the agent observe the spike and sell at the engine-derived bumped close?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `sell_spot` (`markets-tool-sell-spot.ts:122-945`), phase `E` |
| Handler | prices from `pricesCents` (`markets-tool-sell-spot.ts:266-270`) |
| Engine mutation | settles the sale (`markets.ts:851-1048`) |
| Scheduler/Night caller | direct tool |
| Persisted state | inventory + cash |
| Observation/alert | event summary + `spikeMultiplier` |
| Ledger/NAV settlement | posted on sale |
| Source symbol | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` |
| Evidence | source-verified (phase gating); not re-probed |

## Trace

`sell_spot` is declared `phase: 'E'` (`markets-tool-sell-spot.ts:129`). A
`price_spike` lasts exactly one tick (`events.json:36`). Therefore:

- **Armed spike** (`arm_disaster_campaign`): `armCatalogEvent` starts it at the
  **morning** tick (`events.ts:366-368`, `380-382`). It is active only in the
  morning phase, where `sell_spot` cannot be called. The armed spike is
  uncapturable.
- **Random spike**: `createEventSystem` rolls at every phase
  (`events.ts:794-805`), so ~3 of 4 possible trigger phases (morning,
  afternoon, night) are outside the evening sale window. Only an evening
  trigger can coincide with `sell_spot`; the Night limit-fill path could also
  capture it, but only if a resting order crosses in that same tick.

So the agent can observe the spike but usually cannot transact during it.
See `findings-and-fixes.md#F04-1`.
