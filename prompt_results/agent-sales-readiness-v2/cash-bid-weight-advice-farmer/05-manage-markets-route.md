# Stage 5 — Manage-markets route

> Do the `manage_markets action=bid` and `action=weight` dispatcher routes exist
> and return real state, not just notices?

**Answer: the routes exist and return computed data from real state, but they
are read-only by design, and the tool's only mutating action (`enable`) is a
no-op in every agent session.**

## What the design docs claim

- `lat.md/events-markets.md#Market report rhythm`: `manage_markets`
  (`src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`)
  covers opt-in, calendar, cash bid and weight classes; bid/weight stay advisory.
- `lat.md/tool-catalog.md#Markets and logistics` and
  `lat.md/tool-domains.md#Registry groups`: tools are registered once and
  filtered by phase/state; a tool that cannot act should not be advertised.

## What the code actually does

`src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
(order 114.0, domain `markets`, phase `M/A/E`, lines 44–275) is one tool with a
`switch (action)`:

| action | state change | returned data |
|---|---|---|
| `enable` | `enableMarketRhythm(state)` stamps `extendedSystems.marketRhythm` if absent | `{ enabled: true }` |
| `calendar` | none | `MARKET_REPORTS`, alert ids |
| `bid` | none | crop/unit or lot quote + noisy bid + spread |
| `weight` | none | species/weight/class/advice (+ enabling tool on sell) |
| anything else | none | `VALIDATION_ERROR { action }` |

It is registered in `src/farmbench/tools/registry.ts` (import line 82, spread
line 140). `src/farmbench/runner/dispatcher.ts#createSession` stamps
`enableMarketRhythm` on every session (lines 418–426), recording
`marketRhythmEnabledBy` as `preexisting` or `createSession`, so by the time an
agent calls the tool the `enable` branch almost always returns the input state
unchanged.

The tool entry has no `readOnly: true` flag (unlike `get_spot_quote` and
`get_input_market`), because `enable` mutates. Consequences:

- `isReadOnlyTool` is false, so `fallbackArgKeysFor` yields the full
  domain-wide migration schema (probe: 484 keys), including arguments the
  handler never reads (`priceCentsPerBu`, `dueDay`, `dueYearIndex`, …).
- `marketRhythmStatus` is not returned by `calendar`; an agent cannot tell from
  the tool whether rhythm is already on.
- There is no `disable` action.

## Live-caller chain

```
TOOL_REGISTRY (tools/registry.ts:140)
  -> availableToolsForState (tools/registry.ts:1054)   // markets domain, M/A/E
  -> invokeToolCore (runner/dispatcher.ts:1084)
       -> normalizeToolArgKeys -> validateToolArgs -> tool.invoke
createSession (runner/dispatcher.ts:418-426)
  -> enableMarketRhythm (engine/market-rhythm.ts:183)
```

## Fixed-seed probes (`--seed 1`)

Dispatcher session, seed 1:

```
manage_markets {action:'bid', lotId:'L-PROBE-CORN'} -> OK
  {crop:'corn', unit:'bu', bidCents:395, spotQuoteCentsPerUnit:400, spreadCentsPerUnit:-5,
   bidBasis:'lot-quote', enablingTool:'sell_spot'}
manage_markets {action:'weight', herdId:'H-PROBE-CATTLE'} -> OK
  {species:'cattle', weightKg:650, advice:'sell', enablingTool:'send_to_processing'}
```

## What works

- Both routes exist, are reachable in morning/afternoon/evening, and answer from
  live state (`state.market`, inventory, herds).
- Input validation is real: missing/unknown crop, unknown lot, ornamental lots,
  crop/lot mismatch, unknown herd, unsupported species and species/herd mismatch
  all return stable codes instead of guessing.
- `enable` is idempotent and `calendar` is a pure read.

## What is broken or missing for an AI agent

1. **`enable` is a no-op in sessions, yet the UI still sells it as opt-in**
   (`F-ROUTE-1`, medium). `createSession` always stamps the seam
   (`runner/dispatcher.ts:418-426`), `profit-opportunities.ts` still advertises
   `market_rhythm` ("Opt into scheduled market report days", lines 300–304,
   gated only on `state.market`, lines 612–613), and there is no disable action.
2. **One broad schema for a mostly-read tool** (`F-ROUTE-2`, low). Because the
   tool is not read-only, a provider sees the full migration union instead of a
   narrow `action`/`crop`/`lotId`/`species`/`herdId`/`weightKg` surface, which is
   how ignored price args get through (Stage 7).
3. **`calendar` omits status** (`F-ROUTE-3`, low). It does not return
   `enabled`, `appliedReports` or `nextReport`; only `get_input_market` does.
4. **No mutation to audit.** Bid/weight return the input state by construction,
   so under this audit's rule they are advisory-only findings, not passing
   mechanics.

## Fix

- Split the read actions into a read-only tool (for example
  `get_market_signals`) and keep `manage_markets` for `enable`/`disable`, or make
  the schema action-aware so read actions get a narrow closed surface.
- Add `disable` and return `marketRhythmStatus` from `calendar` and `enable`
  (`enabled`, applied reports, next report).
- Remove or reword the `market_rhythm` profit opportunity when the seam is
  already present.
- Give `bid`/`weight` an explicit `advisory: true, settlementAuthority: false`
  label until they feed a settlement path.

## Evidence

| Claim | Evidence | Kind |
|---|---|---|
| Routes exist in one tool | `tools/registry/market-rhythm.ts` 44–275 | source-verified |
| Registered and phase-gated | `tools/registry.ts:140`; `availableToolsForState` 1054 | source-verified |
| Session stamps the seam | `runner/dispatcher.ts` 418–426; `engine/market-rhythm.ts` 183–192 | source-verified |
| Opportunity still offers opt-in | `engine/profit-opportunities.ts` 300–304 and 612–613 | source-verified |
| Broad schema | seed-less `fallbackArgKeysFor('manage_markets')` probe → 484 keys | runtime-probed (helper) |
| Bid/weight outputs | seed 1 dispatcher calls above | runtime-probed |
