# Stage 2 - Domain activation

Prompt stage 2: activate each real optional domain through its concrete tools
and confirm it appears in `activeDomains` and in observations.

## The real domains and their activation sources

`activeDomains` (`src/farmbench/engine/active-domains.ts:11-37`) derives the set
from state presence:

| Domain | Activates when | Concrete tool that writes the state |
|---|---|---|
| `farm` | always | - |
| `livestock` | any herd exists | `buy_livestock` (`tools/livestock/livestock.ts:105-149`) - already active from the opening layer herd (`scenario.ts:228-242`) |
| `apiary`, `bees` | any colony exists | `manage_bees` `establish` (`registry-livestock-bees.ts:273-345`) |
| `machinery` | any machine exists | `buy_machine` / `lease_machine` (`tools/registry/machinery.ts:848`) - already active from `starting_fleet` (`catalog/equipment.ts:170`) |
| `storage` | any structure exists | opening structures (`scenario.ts:119-143`, `779-782`) |
| `manure` | filed MMP `initialFiledAt` | `file_report` (MMP filing, `tools/registry/compliance.ts:482-520`, `initialFiledAt` written at `230`) |
| `aquaculture` | any fish pond exists | `build_fish_pond` (`tools/registry/crop-animal-expansion.ts:473`) |

## What works

- The projection is recomputed from state on every call - it is not frozen at
  session creation - so establishing a colony really makes `apiary`/`bees`
  appear (`observe.ts:3668`), and the same read is used for tool gating and
  dispatch (`tools/registry.ts:967`, `974`; `runner/dispatcher.ts:1188`).
- `domainCapabilityMap` is likewise recomputed (`observe.ts:3669`).

## What is broken or missing

1. **A pivot grows at most one domain.** Because the opening farm already has
   livestock, machinery and structures, `buy_livestock` and `buy_machine`
   cannot change the set, and there is no land domain at all
   (`active-domains.ts:11-37`; `scenario.ts:228-242`, `590`, `779-785`). Only
   `manage_bees` establish adds domains (`apiary`, `bees`).
2. **`bees` has no capability row** and `farm` has none either (AD-02).
3. **The domain set is not monotonic.** Selling the last herd removes
   `livestock` and hides its tools mid-season; the prompt's "activate" framing
   assumes growth only.

## Fix

- Accept that only bee establishment grows the set today, or add domains that
  actually track the pivot legs (for example `land`).
- Add the missing capability rows.
- If domains are meant to gate tools, attach prerequisites to enterprise tools
  rather than relying on `available` predicates alone (AD-05).
