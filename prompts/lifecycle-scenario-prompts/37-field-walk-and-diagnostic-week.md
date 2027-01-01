# Prompt: The field-walk and diagnostic week farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: a farmer walks every field before a side-dress or spray decision, reading the diagnostic tools, preferring evidence over assumption**. The purpose is to find out whether the diagnostic surface actually informs the decision — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a diagnostic that no decision reads, or a rate that cannot be acted on, is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/precision-agronomy.md#Scouting`, `#Soil testing`, `#Pest pressure` — scout, test and pressure reads.
- `lat.md/crops.md#Nutrients and fertilizer` and `#Soil` — nitrogen guidance and application history.
- `lat.md/crop-operations.md#Quality grading` and `#Harvest losses and field history` — harvest outlook and quality schedule.
- `lat.md/weather.md#Forecasts` and `lat.md/events-markets.md#Events` — extreme outlook and event summary.
- `lat.md/compliance-trade.md#Application label checks` and `lat.md/weather.md#Work windows` — bee-spray status and safe spraying.

From these documents first, understand each diagnostic field, which decision it should change, and where its enabling tool lives.

## 2. Adopt the persona

Adopt the perspective of an AI agent walking the farm in one week before a side-dress and a spray decision. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Read each diagnostic, cross-check it against the field history, and then make the side-dress/spray/harvest decision. Confirm that the readouts match the persisted field state and are not stale.

## 3. Trace the multi-day loop

Walk each stage and check whether the diagnostic actually changes a decision (not an unread payload):

1. **Field walk** — `get_nitrogen_guidance`, `get_fertilizer_applications`, `get_erosion_status` — do they show the current nitrogen recommendation, what was already applied, and the erosion status?
2. **Crop outlook** — `get_field_harvest_outlook` and `get_quality_schedule` — do they show the projected harvest window and the quality/time constraints for the crop?
3. **Risk reads** — `get_spatial_exposure`, `get_disease_risk`, `get_bee_spray_status` — do they expose the spatial risk, disease pressure and pollinator-safe spray window?
4. **Weather/event context** — `get_extreme_outlook` and `get_events_summary` — do they give the active extreme risks and objective event summaries without claiming causal impact?
5. **Decision** — after reading, can the agent apply the correct rate/date (side-dress, spray, harvest) and do those reads agree with the actual handler outcome?
6. **Staleness** — does a later state change (rain, spray, harvest) update the readouts rather than leave a stale value?
7. **Unknown-input behaviour** — do unknown ids return `UNKNOWN_ID` with the valid list, without mutating state?
8. **Evidence** — do the reads and the resulting action reconcile on the fixed seed, or is a readout dead?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that every diagnostic is registered, reads the same authority as the handler, and is not an orphan. Specifically verify:

- `src/farmbench/tools/registry/observability.ts` — `get_nitrogen_guidance`, `get_erosion_status`, `milk_test` registration
- `src/farmbench/tools/registry/observe.ts` — `get_fertilizer_applications`
- `src/farmbench/tools/registry/quotes.ts` — `get_field_harvest_outlook`, `get_quality_schedule`, `get_spatial_exposure`, `get_disease_risk`
- `src/farmbench/tools/livestock/bees.ts` — `get_bee_spray_status`
- `src/farmbench/tools/registry/events.ts` — `get_extreme_outlook`, `get_events_summary`
- `src/farmbench/engine/soil.ts#erosionLossKgHaPerYear`, `src/farmbench/engine/nutrient-recommendations.ts`
- `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/events.ts` (or events-breadth) — event summaries
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the diagnostic reads and the decision they support. Do not audit unrelated crop mechanics beyond what the reads expose. Do not weaken a read or threshold gate; report the gap instead.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/field-walk-and-diagnostic-week/` under `prompt_results/`. Within it create markdown documents mapping each read, the decision it supports and the observed values, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-read notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed walk exercise showing the observed result.
