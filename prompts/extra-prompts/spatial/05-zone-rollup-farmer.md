# Prompt: The zone-rollup farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: cell quality rolls into zone means, field quality and NAV**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-internals.md#Cell nutrient and spray health` — how `qDayForCell` and `qDayRollup` aggregate per-cell quality into zone means.
- `lat.md/engine-support.md#Zones and spatial readers` — how zone NAV, pagination and spatial health readers feed reports.
- `lat.md/spatial-realism.md#Field zones` — zone acreage and shape constraints that decide correct weighting.
- `lat.md/scoring.md` — how field quality and zone crop value become NAV.
- `lat.md/simulation.md` — the four-phase clock that bounds when rollups are committed.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what the cell-to-zone rollup is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent manages fields split into uneven zones, tracks cell quality through the season, and checks that a high-quality small zone does not outweigh a low-quality large zone in field quality and NAV. It does not chase varieties, trade grain or run livestock — rollup correctness is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether the cell-to-zone-to-field quality rollup is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see per-zone soil/crop state, zone acreage, field quality and the NAV breakdown before it acts?
2. **Cell quality** — verify `qDayForCell` produces a bounded, GDD-weighted quality value for each cell.
3. **Zone means** — drive `qDayRollup`; are zone means weighted by worked area or acreage rather than a plain arithmetic mean of cells?
4. **Uneven zones** — give zones very different acreage; does `rollupZoneScalars` weight by acreage, or let a small zone dominate?
5. **Zone value** — trace `zoneCropValues`; is zone crop value consumed by scoring to produce NAV, or left as an unused reader?
6. **Field quality and NAV** — change one zone's quality; does field quality and total NAV move by the correctly weighted amount in the same seeded run?
7. **Live callers** — find live callers of `qDayRollup`, `zoneCropValues` and `rollupZoneScalars`; are any reached from a tick or scoring path, or only from tests?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the rollup guarantee holds, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** acreage weighting may be replaced by arithmetic means. Specifically verify:

- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup` — does it aggregate cell quality with worked-area weighting, and find its live callers?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell` — is per-cell quality the actual input to the rollup in a live tick?
- `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` — is this the value scoring reads for zoned fields, or only a test helper?
- `src/farmbench/engine/field-zones.ts#rollupZoneScalars` — are zone scalars weighted by acreage rather than an arithmetic mean?
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache` — does memoization change the weighting or just cache it?
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — does NAV actually include the zone rollup?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit tillage physics, herd valuation or marketing except where the cell-to-zone rollup directly changes them. The lens is whether the cell-to-zone-to-field quality rollup is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
