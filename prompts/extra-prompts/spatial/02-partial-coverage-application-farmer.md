# Prompt: The partial-coverage application farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: half-field applications burn locally, spread pests and respect buffers**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-internals.md#Cell nutrient and spray health` — how per-zone nutrient deposits, local burn, pest spread and setback buffers are resolved for partial coverage.
- `lat.md/weather.md#Field weather` — hail swaths, downwind drift and per-cell weather that condition a local spray outcome.
- `lat.md/scheduler.md#Coverage and zones` — how a work order records which cells or zones a pass actually worked.
- `lat.md/simulation.md` — the four-phase clock that bounds when a partial application is committed.
- `lat.md/tool-catalog.md` — which fertilize, manure, spray and coverage tools are actually exposed to the agent.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what partial-coverage application is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent intentionally treats half a field at double the per-acre rate, checks that only the worked half gains nutrients and burns, and verifies that setbacks and drift still block or shift deposits. It does not chase varieties, trade grain or run livestock — local partial-application effects are the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether partial-coverage applications are live, observable and correctly settled.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see coverage masks, zone acreage and setback geometry before it requests a half-field pass?
2. **Coverage truth** — does rasterizing a half-field pass mark only worked cells, and is that mask carried into the application rather than discarded?
3. **Local nutrient deposit** — drive `applyFertilizerToZones` on half the field at a doubled rate; does only the worked zone gain N/P/K and burn locally instead of a whole-field mean?
4. **Manure and buffers** — drive `applyManureToZones`; does `bufferMaskBlocked` keep setbacks from being spread even when the pass is partial?
5. **Spray damage and pests** — does `sprayDamageForDeposit` burn only the over-sprayed zone, and does pest pressure move to neighbouring zones rather than vanish?
6. **Weather coupling** — do field weather and downwind drift shift which cells receive the local spray, and does a hail day change the observed outcome?
7. **Live callers** — trace live callers of the four deposit helpers; are they reached from a tool-driven work order, or only from tests?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the partial-coverage guarantee holds, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a partial pass may be averaged to a whole-field rate. Specifically verify:

- `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones` — find its live callers; is a half-field deposit applied only to the covered zones?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyManureToZones` — does manure follow the same partial-coverage rule, or is it spread across the whole field?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#bufferMaskBlocked` — are setbacks enforced per cell on the partial pass, not just reported?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#sprayDamageForDeposit` — does over-rate damage stay local to the worked cells?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#spreadPestZoneToZone` — does a local application move pest pressure between zones?
- `src/farmbench/engine/spatial/coverage.ts#workedFraction` — is worked area the denominator so a partial pass is not silently averaged to a whole-field rate?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit irrigation hardware, tillage timing or marketing except where a partial application directly changes them. The lens is whether partial-coverage applications are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/02-partial-coverage-application-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
