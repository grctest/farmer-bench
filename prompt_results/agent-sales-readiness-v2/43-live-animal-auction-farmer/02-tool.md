# Tool

## Scope

Is `manageLivestockDepth` action=auction exposed and routed by the dispatcher?

## Verdict

**Reachable and routed, but not exposed.** `manage_livestock` is registered and the
dispatcher reaches `manageLivestockDepth` with `action === 'auction'`. The call works and
settles. The action string is never advertised to the agent (tool description, action enum,
observation, levers, weight advice), and the fallback input schema advertises ignored
price/reserve arguments as if they were live inputs.

## Routing chain (source-verified)

1. `src/farmbench/tools/livestock/livestock.ts:131-139` — `manage_livestock` entry
   (`phase: 'M/A/E'`, `available: state => state.livestock.length > 0`,
   `invoke: manageLivestock`).
2. `src/farmbench/tools/livestock/registry-livestock.ts:405-431` — `manageLivestock`
   dispatches to the handler table, then follow-ups, then husbandry, then
   `manageLivestockDepth`.
3. `src/farmbench/tools/livestock/registry-livestock-depth.ts:270` —
   `if (action === 'auction')`, reaching `auctionBidsForState` (line 416),
   `auctionSale` (line 425) and the `AUCTION_UNSOLD` early return (line 437).
4. `src/farmbench/tools/livestock/registry-livestock-depth.ts:189` — exported
   `manageLivestockDepth` (the symbol named in the prompt).

## What is exposed to the agent (runtime-probed, seed 1)

```
providerVisibleTools() -> manage_livestock
  description contains "auction": false
  inputSchema.properties.action  : {"type":"string"}   (no enum)
  inputSchema.properties.reserveCentsPerHead : present
```

- `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3660`) omits `auction` and has no
  consumer in `src/` (only imported by one unit test).
- The observed failure/latency behaviour is correct: over-asking head returns
  `INSUFFICIENT_INVENTORY` with `available`.

## Runtime probe (seed 1)

```
SALE {"ok":true,"code":"OK","sold":true,"winning":538,"gross":538,
      "commission":11,"shrink":13,"fee":161,"net":353,"valueRemoved":800,
      "spread":0.136,"ignored":[]}
CASH {"before":10000000,"after":10000353,"delta":353}
HERD_AFTER [{"id":"H-001","head":59,"value":47200}]
TOO_MANY {"ok":false,"code":"INSUFFICIENT_INVENTORY",
          "data":{"herdId":"H-001","headCount":99999,"available":59}}
```

So the tool is routed, mutates state, and settles cash. The defect is discoverability and
schema honesty, not routing.

## Missing for an AI agent

- No `auction` in the description or the action enum.
- No phase-aware hint that the auction is `M/A/E` (same as the parent tool).
- Schema advertises `reserveCentsPerHead`, `commissionBps`, `shrinkPct`, `yardageCentsPerHead`
  (derived from the handler's ignored-argument list) — the agent is invited to send values
  that are silently discarded.
- `manage_livestock` disappears entirely once the last head is sold
  (`available: state => state.livestock.length > 0`), so an agent cannot inspect an empty
  auction outcome afterwards.

## Fixes

- Add `auction` to the description and to `MANAGE_LIVESTOCK_ACTIONS`, and reference that
  list from the tool definition (`liveActions` / `actionEnum`).
- Filter ignored price/reserve arguments out of `fallbackArgKeysFor` /
  `fallbackInputSchema` for the auction path, or document them in the description as
  echoed-only.
- Return the applied reserve (`reserveCentsPerHead`) and `buyerId` on the success payload
  (the latter is already present).
