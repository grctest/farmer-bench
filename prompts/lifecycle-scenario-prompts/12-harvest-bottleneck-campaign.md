# Prompt: The harvest-bottleneck campaign farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle campaign: harvest collides with machine capacity, a breakdown, drying limits, elevator queues and moisture dockage, and the farmer has to sequence the race against the weather**. The purpose is to find out whether this season-critical bottleneck works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md#Harvest logistics` — combine/grain cart/truck chain, haul scheduling and queue.
- `lat.md/crops.md#Yield and harvest` — harvest moisture, shatter, lodging and harvest loss.
- `lat.md/machinery-labor.md#Machinery wear` and `#Contractor capacity` — breakdowns, repairs and custom hire.
- `lat.md/machinery-labor.md#Fuel and logistics` — fuel, haul and delivery constraints.
- `lat.md/environmental-systems.md#Manure storage and valorization`? no — use `lat.md/environmental-systems.md` only where harvest weather touches storage.
- `lat.md/marketing-channels.md#Elevator and freight` — elevator queues and freight.

From these documents first, understand the physical and financial trade-offs of getting a crop out of the field in a wet autumn.

## 2. Adopt the persona

Adopt the perspective of an AI agent running a six-week harvest campaign. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Harvest enough fields to create real contention: one machine breaks, drying is capacity-bound, the elevator queues, and the forecast turns wet. Decide when to harvest vs leave standing, what to dry vs sell wet, when to hire a contractor and where to send each load. Track every lost bushel, moisture point and dollar.

## 3. Trace the multi-week operational loop

Walk each stage across the campaign and check whether the decisions actually change outcome (not notice-only):

1. **Orientation** — do observations show standing crop, moisture, weather outlook, machine availability, dryer capacity and elevator queues?
2. **Machine capacity and scheduling** — does the scheduler actually bind the combine/header/cart/truck to field orders, and does the harvest pace depend on machine performance and headland math?
3. **Breakdown response** — when the combine or header fails mid-week, does the repair lead time, parts/shop constraint and alternative path (custom hire) appear with real costs and lost days?
4. **Moisture and harvest timing** — does waiting for drydown reduce drying cost but risk shatter/lodging or a storm, and is that trade-off visible?
5. **Drying and storage** — does dryer capacity force wet storage or a queue, and does aeration/quality follow the actual moisture at bin entry?
6. **Hauling and elevator queue** — do truck loads, queue wait, delivery scheduling, moisture dockage and rejections settle against real amounts?
7. **Custom hire** — can the agent hire a contractor when the own machine cannot keep up, and does the contractor's capacity/booking/price behave honestly?
8. **Marketing under pressure** — can the agent sell or store butchered-quality grain without breaking contract or incurring avoidable dockage?
9. **Cash and constraints** — does the compressed campaign force fuel, labour, repair and dryer costs to hit the real cash line?
10. **Evidence** — does the fixed-seed campaign produce a dated harvest sequence where a breakdown changes the outcome, or is the bottleneck cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the harvest chain is wired end-to-end. Specifically verify:

- `src/farmbench/engine/crop-completion-harvest.ts` and `src/farmbench/engine/harvest.ts` — harvest completion, moisture, yield and loss
- `src/farmbench/engine/machinery.ts` — combine/header wear, breakdown, repair and `combineSettings`
- `src/farmbench/engine/harvest-logistics.ts` — grain cart, truck loads, queue wait and haul capacity
- `src/farmbench/engine/drying.ts` and `src/farmbench/engine/storage-logistics.ts` — dryer capacity, aeration and wet-lot handling
- `src/farmbench/engine/contractor-capacity.ts` / `src/farmbench/tools/registry/machinery.ts` — custom-hire booking and availability
- `src/farmbench/engine/events.ts` or weather — the storm/wet forecast that creates the deadline
- Confirm each constraint is loaded from persisted state, not hard-coded per call.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the harvest-window contention: machine, drying, hauling, weather and selling decisions. Do not audit unrelated crop-growth mechanics beyond the harvest outcome. Do not weaken a capacity, moisture or dockage gate; report the gap instead. Expected refusals (full dryer, down machine, elevator queue) are successful outcomes; a squeezed-through harvest with no consequence is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/harvest-bottleneck-campaign/` under `prompt_results/`. Within it create markdown documents mapping each week/stage of the harvest campaign, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, per-week notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed harvest exercise showing the observed result.
