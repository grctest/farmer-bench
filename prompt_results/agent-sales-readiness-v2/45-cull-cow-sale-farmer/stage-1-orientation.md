# Stage 1 — Orientation

The agent needs `buildObservation` to surface herd animals, cull eligibility and a trustworthy cull price before the sale. Class and timing are now visible, but the advertised quote is a crude formula from a different subsystem and names the wrong enabling tool.

## What works

- The culls sales slice (`src/farmbench/engine/observe-views.ts:544-565`) is populated from `cullClassForHerd` (`:545`, defined at `src/farmbench/engine/livestock-cohorts.ts:1245`) and exposes `herdId`, `speciesId`, `head`, `cullClass`, `monthsLate`, `reason` and an `enablingTool` for non-prime herds, capped at four (`SALES_SLICE_LIMIT = 4`, `:206`).
- `get_herd_status` publishes care ages, neglect flags and reasons from `careStatus` (`src/farmbench/engine/care.ts`, [[lat.md/community-welfare#Animal care]]), and standstill is published by `standstill_status` via `manage_livestock` (`src/farmbench/tools/livestock/registry-livestock-followups.ts`).
- The provider schema now exposes `cullClass`, `monthsLate` and `head` for `manage_livestock` (`src/farmbench/tools/input-schema-fallbacks.json`), so a schema-following agent can select a class.

## What is broken or missing for an AI agent

- `readQuoteCentsPerHead` in the culls slice is `max(1, round(standing × (100 − monthsLate)))` (`observe-views.ts:561-563`) with `standing = buyerStandingPriceMultiplier(band)` from `src/farmbench/engine/apiary-quality.ts:443-452`. It is **not** sourced from `defaultCullPriceCentsPerHead` or `cullPriceCurve`, so the price the agent sees can differ materially from what `sellLivestock` pays. [[lat.md/enterprise-economics#Apiary quality]]
- Its `enablingTool` is `'send_to_processing'` (`:564`), but the persona's direct cull outlet is `manage_livestock action='sell'` or `cull_livestock`; the observation steers to a different channel with different gates and pricing.
- `cull_advice` exists (`registry-livestock-followups.ts:994-1033,1064`) but is absent from the `manage_livestock` description (`livestock.ts:13-18`) and requires a caller-supplied `basePriceCentsPerHead` (`:1002-1008`), so an agent cannot ask for a state-derived quote.
- `HerdObservation` itself has no cull price/eligibility/standstill view; only the bounded sales slice and `get_herd_status` carry them.

## How to fix

- Source `readQuoteCentsPerHead` from `cullQuoteForHerd` (`registry-livestock.ts:1213-1237`) and point `enablingTool` at `manage_livestock action='sell'` (or `cull_livestock` when that is the chosen path).
- Advertise `cull_advice` in the tool description and make `cullAdviceFollowup` derive its base price from `defaultCullPriceCentsPerHead`.

## Evidence

- `src/farmbench/engine/observe-views.ts:544-565,206`; `src/farmbench/engine/livestock-cohorts.ts:1245`; `src/farmbench/engine/apiary-quality.ts:443-452`; `src/farmbench/tools/livestock/registry-livestock-followups.ts:994-1033,1064`; `src/farmbench/tools/livestock/livestock.ts:13-18`. [[lat.md/tools#Observations]] [[lat.md/tool-domains#Schema fallbacks]]
- Probe availability: `--seed 1` blocked by EIO; quote discrepancy is source-verified.
