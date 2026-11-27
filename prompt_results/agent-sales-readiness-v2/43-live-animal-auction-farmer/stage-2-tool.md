# Stage 2 — Tool

`manageLivestockDepth action=auction` must be exposed and routed by the dispatcher. It is: one registration, a single action chain, and a fallback schema that can express the auction keys.

## What works

- `manage_livestock` is registered once at `src/farmbench/tools/livestock/livestock.ts:8-21`; `invokeTool` resolves it through `findTool` in `src/farmbench/runner/dispatcher.ts#invokeToolCore`, and `manageLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:187`) delegates unrecognised actions to `manageLivestockDepth` (`:204`).
- `manageLivestockDepth` is defined at `src/farmbench/tools/livestock/registry-livestock-depth.ts:151`; the `auction` branch runs from about `:260` through `:463`.
- The fallback schema for `manage_livestock` accepts `action` as a free string and the auction-related keys (`headCount`, `herd_id`, `transportCondition`, `hours`, `premiumChannel` where listed) through `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` and `COMMON_TOOL_ARG_KEYS`. [[lat.md/tool-domains#Schema fallbacks]]
- Real sale gates run before the auction: `transportWelfare` (`:309-314`) and standstill/quarantine/withdrawal checks upstream in `manageLivestock`/`manageLivestockDepth`.

## What is broken or missing for an AI agent

- The action is not named in the tool description (stage 1), so discovery depends on source or guesswork.
- `auctionEconomicsArgs` (`registry-livestock-depth.ts:340-346`) includes `reserveCentsPerHead`, `commissionBps`, `yardageCentsPerHead` and `shrinkPct` as caller inputs; all are reported ignored (stage 5), so an agent can pass them but they do nothing.
- No `auction_quote` read tool exists, so the agent cannot preview base, reserve or fees before committing.

## How to fix

- Advertise `auction`, `headCount` and `premiumChannel` in the tool description/provider hint and add an `auction_quote` read tool returning the same engine values the settlement branch uses.

## Evidence

- `src/farmbench/tools/livestock/livestock.ts:8-21`; `src/farmbench/tools/livestock/registry-livestock.ts:187,204`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:151,260-463`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`. [[lat.md/tool-catalog#Field and animals]]
- Probe availability: `--seed 1` blocked by EIO; routing is source-verified.
