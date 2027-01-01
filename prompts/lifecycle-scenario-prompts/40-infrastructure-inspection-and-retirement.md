# Prompt: The infrastructure inspection and retirement farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: a farmer inspects the built infrastructure — structures, electrical/infrastructure assets, standalone generation and the grain elevator — then decides what to keep, repair, meter or retire**. The purpose is to find out whether the infrastructure status/quote/disposal path works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a status or quote that no action reads is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Farm utilities` — structures, wells, power and utilities.
- `lat.md/machinery-labor.md#Automation and energy entities` — generators, standalone generation and automation assets.
- `lat.md/enterprise-economics.md#Diversified enterprises` — energy/agritourism assets and retirement.
- `lat.md/land-water.md#Farm security` — infrastructure controls.
- `lat.md/scoring.md#NAV and outcomes` — how infrastructure assets sit in NAV.

From these documents first, understand what counts as infrastructure, how its condition/resale is priced, and how it is retired without leaving a stale liability.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer doing an infrastructure walk-through and retirement review. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Inspect structure status, get the elevator inspection quote, check standalone-generation metering, and dispose of an unneeded infrastructure asset (after trying to dispose of one that is still linked to a structure). Record the state, quote and resulting NAV/cash.

## 3. Trace the multi-day loop

Walk each stage and check that the status/quote actually matches the action (not a decorative read):

1. **Structure status** — does `get_structure_status` show the structures' condition, capacity, use and any linked infrastructure asset?
2. **Elevator inspection quote** — does `quote_elevator_inspection` expose the real price/requirements for an inspection, and can the farmer act on it?
3. **Standalone generation** — does `meter_standalone_generation` credit the bounded surplus and show the generator/site state it comes from?
4. **Linked disposal refusal** — does `dispose_infrastructure_asset` refuse an asset still linked to a live structure and name the selling tool?
5. **Disposal** — does disposing of an unlinked asset credit its condition-priced salvage to cash and remove it from NAV?
6. **Once-only** — can the same asset be disposed of twice or its salvage double-posted?
7. **Condition/value** — does the salvage quote reflect the persisted condition/registration cost, not a caller figure?
8. **Observation** — can the farmer see the infrastructure and its disposal/sell options before acting?
9. **Evidence** — does a fixed-seed inspection/retirement exercise reconcile status, quote and cash/NAV, or is the surface cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that the status/quote helpers read the same authorities as the disposal/settlement path. Specifically verify:

- `src/farmbench/tools/registry/infrastructure.ts` — `get_structure_status`, `dispose_infrastructure_asset`
- `src/farmbench/tools/registry/logistics.ts` — `quote_elevator_inspection`
- `src/farmbench/tools/registry/diversification.ts` — `meter_standalone_generation`
- `src/farmbench/engine/infrastructure-assets.ts` / `infrastructure-service.ts` — structure/asset condition and NAV
- `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus`, `#powerContinuitySummary`
- `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `#infrastructureAssetNavCentsFor`
- Confirm the disposal path removes the asset from every NAV bucket and refuses a linked asset with the enabling tool.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on infrastructure status, quotes and disposal. Do not audit unrelated utility or energy economics beyond what the assets touch. Do not weaken a link or NAV guard; report the gap instead.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/infrastructure-inspection-and-retirement/` under `prompt_results/`. Within it create markdown documents mapping each read and action to the observed result, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-stage notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed inspection/retirement exercise showing the observed result.
