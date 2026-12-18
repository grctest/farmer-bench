# Stage 2 — Tool exposure and dispatch

Question: is `manageLivestockDepth action=auction` exposed and routed by the dispatcher?

## Registry chain (source-verified)

1. `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` registers `manage_livestock`
   (order 81, domain `livestock`, phase `M/A/E`, `available` only when `state.livestock.length > 0`,
   `prerequisite: 'livestock'`).
2. `src/farmbench/tools/registry.ts#availableToolsForState` filters the registry by phase, domain and
   farm state; the livestock-only gate in `LIVESTOCK_ONLY_TOOLS` keeps the animal mutation tools
   hidden until a herd exists.
3. `src/farmbench/runner/dispatcher.ts#invokeTool` → `#invokeToolCore` validates the call and hands it
   to `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`.
4. `manageLivestock` checks its handler table, then the follow-up and husbandry layers, then calls
   `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
   (`registry-livestock.ts:416-423`).
5. `manageLivestockDepth` matches `action === 'auction'` at `registry-livestock-depth.ts:269` and runs
   the full settlement branch.

There is no `action` enum gate anywhere: `MANAGE_LIVESTOCK_ACTIONS` is a plain exported array with no
internal caller (grep over `src/` returns only its definition at `registry-livestock.ts:3597`), so the
handler dispatch table, not the enum, decides reachability.

## Runtime probe (seed 1)

`invokeTool(session, 'manage_livestock', { action:'auction', herdId:'H-001', headCount:1 })`:

```
{"ok":true,"code":"OK","status":"ok"}
winningBidCentsPerHead 538, netCents 353, cash 10,000,000 -> 10,000,353,
herd H-001 60 -> 59 head, value 48,000 -> 47,200 cents
```

The action is genuinely reachable, phase-legal in the morning, gated by the shared livestock sale gate
(`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` with `allowImmatureLiveSale: true`),
and settles real state.

## What is broken for an AI agent

- **Not advertised.** The `manage_livestock` description (`livestock.ts:97`) lists 31+ actions and never
  mentions `auction` (or `processor_delivery`). An agent reading its tools cannot discover the verb.
- **Dead advertised enum.** `MANAGE_LIVESTOCK_ACTIONS` is described as the "agent-advertised
  `manage_livestock` action enum" but nothing consumes it, and it omits `auction`; even if something
  did consume it, the action would be hidden.
- **No observation or guide entry** (see [01-orientation.md](01-orientation.md)).
- The only advertisement is the browser-side `src/_astro/src/game/action-catalog.ts#auction-livestock`,
  which does not exist in a model's tool surface.

## Verdict

Reachable and functional for a caller who already knows the literal string; not exposed to an agent
that has to discover it. This is the "advisory-only helper or notice-only tool is a finding" case in
reverse: a live mutation tool with no published path to it.

## Fix

- Add `'auction'` and `'processor_delivery'` to `MANAGE_LIVESTOCK_ACTIONS` and to the `manage_livestock`
  description, with the required arguments (`herdId`, `headCount`, optional `transport`,
  `transportHours`).
- Add an `auction` verb to `src/farmbench/tools/livestock/lifecycle-verbs.ts#LIFECYCLE_VERB_GUIDE`
  mapping to `manage_livestock` with `action: 'auction'`.
- Add a `get_livestock_auction_quote` read (or extend `get_auction_quote`) that surfaces reserve and bid
  band for a named herd, so discovery does not depend on the description alone.
