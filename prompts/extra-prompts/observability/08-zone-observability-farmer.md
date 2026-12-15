# Prompt: The zone-observability farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: zone alert cause chains and paged reads are additive and data-gated**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/engine-support.md#Zones and spatial readers` — how zone alerts and paged spatial reads are defined.
- `lat.md/spatial-realism.md#Field zones` — what zones exist (every run is the single realism mode).

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what additive, data-gated zone observability is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a fixed seed and a legacy-data-shape state (no zones, cohorts or grid) and confirm zone cause-chain alerts and paged reads appear only when zone/pen detail exists, with observations byte-identical in the legacy shape. Walk page cursors across a large zone set to confirm no cell is dropped or duplicated. The audit is not about whether the farm is broadly profitable; it is about whether zone observability is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Tool exposure** — are the paged zone/grid/herd read tools registered, routed and callable from a fixed-seed run?
2. **Alert source** — trace `buildZoneAlerts` to see the cause chains and severity it attaches to each zone alert.
3. **Briefing mapping** — trace `zoneBriefingAlerts` to confirm the cause chain and severity survive into the observation.
4. **Page bounds** — confirm `OBS_PAGE_MAX` caps page size and `paginate` validates limit and cursor.
5. **Cursor walk** — page through a large set and confirm every cell appears exactly once, in a stable order.
6. **Fidelity split** — confirm these slices are empty in the legacy data shape and observations are unchanged.
7. **Action** — can the agent act on a zone alert through a real tool and settle it?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence of correct zone reads, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** page cursors may drop cells when the limit is capped or the cursor advances incorrectly, and the additive realism module may perturb the legacy data shape instead of leaving observations byte-identical. Specifically verify:

- `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` — check cause-chain construction and severity labels.
- `src/farmbench/engine/zone-observability.ts#paginate` and `#OBS_PAGE_MAX` — check cursor math, limit clamping and cap enforcement.
- `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` — confirm the mapping preserves cause chains and stays empty without zone/pen detail.
- For every helper the docs name, find its live caller: a published function with no live caller is a defect to record.
- Confirm observations are byte-identical on the legacy data shape with the realism module present and absent.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where zone observability directly changes them. The lens is whether zonal cause chains and paging are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/observability/zone-observability-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
