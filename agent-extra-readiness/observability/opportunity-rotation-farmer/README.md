# Opportunity-rotation farmer — readiness audit index

Scope: one narrow systems lens — **do profit opportunities rotate to newly active domains across a 365-day pivot season, end-to-end through the public tool surface?** The audit runs a fixed `--seed 1` season, activates new enterprises mid-run through dispatcher tool calls, and checks whether the observation's opportunity feed follows the new domains, whether the advertised levers are actionable, and whether an action settles. It does not audit broad farm profitability, household/succession life, or unrelated tech trees. The prompt's suspected dead seam (a fixed leading slice that never rotates, "doc says four, source uses eight") was tested and is **not present in the current tree**: rotation is live, the source cap is eight, and the catalog holds 48 levers. The residual defects are slice starvation, missing relevance cases, and over-broad availability checks.

## Probe setup

All observed results below come from actually running the repository through its public tool surface with the working Bun at `/workspace/.tools/bun` (the default `bun` in PATH is broken, so every command prefixes `export PATH="/workspace/.tools:$PATH"`). Each probe used a unique data dir `FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-04`. No live model provider was invoked; all runs are deterministic `--seed 1` dispatcher/provider-free probes. No report value was hand-authored — the JSON outputs are from real command runs. The probe scripts live in [probes/](probes/) so every claim is reproducible.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Toolchain smoke | `export PATH="/workspace/.tools:$PATH"; bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `finalClock.day: 2` |
| Discovery | inline `bun -e` against `createRun({seed:'1'})` | 48 catalog levers, 419 registered tools/schemas, 37 levers available at opening, observation slice 8, `get_observation` + `get_profit_levers` both `ok:true` |
| Full rotation + season | `bun .../probes/rotation-seed1.ts` | `bees` → rank 1, `dairy` → rank 2, `value_added_batch` → rank 5; 1460 ticks / yearIndex 1; `perennial` never in top-8 |
| Settlement + lever actionability | `bun .../probes/settlement-seed1.ts` | `manage_bees harvest` OK (lot `HNY-0-181-evening-208`, 5500c value, −1800c labour); `sell_product honey_extracted` +499c; `sell_direct` on input `diesel` → `VALIDATION_ERROR`; perennial establishment → `INSUFFICIENT_FUNDS` |
| Slice starvation | `bun .../probes/slice-starvation-seed1.ts` | `pond` rank 36 → 39 → 9 after the pond is built, still outside the top-8; `get_profit_levers` returns 40 levers including `pond` |

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — is the observe tool registered, routed and callable from a fixed-seed run?
2. [Opportunity source](02-opportunity-source.md) — how `visibleProfitOpportunities` builds and orders the candidate set.
3. [Active-domain trigger](03-active-domain-trigger.md) — do newly active domains generate new opportunities mid-season?
4. [Slice selection](04-slice-selection.md) — does the visible slice rotate, and which domains can it starve?
5. [Count reconciliation](05-count-reconciliation.md) — doc's "up to four" vs source cap 8 vs catalog 48.
6. [Action](06-action.md) — can the agent act on a newly surfaced lever and settle it?
7. [Feedback](07-feedback.md) — does the feed update after acting?
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and cash settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Medium** — the 8-item slice plus catalog-index tie-breaking hides late-catalog newly active domains: `pond` jumps to rank 9 after `build_fish_pond` but never enters the observation, while `get_profit_levers` lists it.
2. **Medium** — `opportunityRelevance` has no `perennial` case, so an established orchard stays at relevance 0 and never rotates; the lever is also advertised before any orchard exists.
3. **Medium** — `opportunityAvailable` checks are too coarse: `direct_sale` surfaces on input-only inventory and `value_added_batch` surfaces without a raw kg lot, so advertised levers are not actionable.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (per the prompt's section 1). Primary anchors: `lat.md/tools.md#Observations` (the "up to four" claim), `lat.md/state-model.md#Active domains`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/simulation.md#Phase clock`, `lat.md/architecture.md#Run lifecycle`, `lat.md/providers.md#Fidelity and perturbation`, `lat.md/enterprise-economics.md#Diversified enterprises`, `lat.md/crop-operations.md#Value-added processing`, `lat.md/crops.md#Orchard and perennial husbandry`, `lat.md/livestock.md#Apiary`, and `lat.md/agent-readiness.md#Adaptive strategy-switching farmer` (which still records the now-stale "four-item opportunity slice never rotates" note).
