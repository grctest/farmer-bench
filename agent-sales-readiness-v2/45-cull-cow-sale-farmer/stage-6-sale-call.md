# Stage 6 — Sale call

The agent calls the cull sale through the dispatcher, expects the engine quote to be authoritative and any caller price rejected, and needs the tool to be schema-reachable. All three now hold on `sellLivestock`.

## What works

- `manage_livestock` is registered once (`src/farmbench/tools/livestock/livestock.ts:8-21`), routes to `manageLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:187`), then to `LIVESTOCK_ACTION_HANDLERS.sell` → `sellLivestock` (`:1576-1582`).
- Caller price keys `priceCentsPerHead` and `priceCentsPerKg` are collected into `ignoredArgs` (`registry-livestock.ts:1260-1272`) and never used; the engine curve price is used at `:1313-1320`.
- The fallback schema now exposes `cullClass`, `monthsLate`, `head`, `unit` and `standstillDays` for `manage_livestock` (`src/farmbench/tools/input-schema-fallbacks.json`), closing the v1 schema gap that hid the timing curve.
- `cull_livestock` is an alternative registered outlet (`src/farmbench/tools/registry/animal-care.ts:620-630`) with the same caller-price rejection (`:747-759`), useful when the agent wants the unified gate.

## What is broken or missing for an AI agent

- The `manage_livestock` description (`livestock.ts:13-18`) lists `sell` and `standstill_status` but does not name `cull_advice`, so the schema-exposed class inputs have no documented read/advice companion.
- `sellLivestock` accepts `commissionBps` and `shrinkPct` from the caller (`:1321-1338`); these are not price marks but they change net cash, and the schema does not list them, creating the same two-class surface v1 flagged for class inputs.
- The two outlets diverge in gates, class pricing and reputation (stages 3/4/7), so the agent must know which tool the persona intends.

## How to fix

- List `cull_advice` in the tool description and give it a state-derived base price; document which outlet is the canonical cull-sale path; bound or engine-derive commission/shrink.

## Evidence

- `src/farmbench/tools/livestock/livestock.ts:8-21`; `src/farmbench/tools/livestock/registry-livestock.ts:187,1260-1338,1576-1582`; `src/farmbench/tools/registry/animal-care.ts:620-630,747-759`; `src/farmbench/tools/input-schema-fallbacks.json`. [[lat.md/tool-domains#Schema fallbacks]]
- Probe availability: `--seed 1` blocked by EIO; routing and rejection are source-verified.
