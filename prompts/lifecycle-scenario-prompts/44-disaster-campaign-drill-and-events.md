# Prompt: The disaster-campaign drill and event farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: before a known extreme season, an operator arms a compound-disaster campaign, reads its schedule and extreme outlook, and tracks the objective event summaries as the hazards arrive**. The purpose is to find out whether the disaster-campaign/event read surface works end-to-end — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; an armed campaign or outlook that no event system reads is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md#Events`, `#Event magnitude and breadth` — event kinds, timing and breadth.
- `lat.md/weather.md#Climate regimes` and `#Daily weather` — extreme weather and the compound-disaster campaigns.
- `lat.md/environmental-systems.md#Weather, physics and reachability` — environmental response.
- `lat.md/season-workflows.md#Reports` — where the event evidence is recorded.
- `lat.md/finance.md#Ledger` — the campaign retainer and event losses.

From these documents first, understand how a campaign is armed, what the retainer charges, which events it stages, and how the event summary reports them.

## 2. Adopt the persona

Adopt the perspective of an operator setting up a stress test or planning for extreme weather. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Arm a compound-disaster campaign for a future start day, read the schedule and extreme outlook for the named hazards, advance through the days, and read the objective event summaries. Confirm the events fire on the documented days and the retainer settles.

## 3. Trace the multi-day loop

Walk each stage and check that the armed campaign and reads agree (not a cosmetic flag):

1. **Arming** — does `arm_disaster_campaign` validate the campaign/event id and start day (1–365), charge the documented retainer, and refuse a second active campaign?
2. **Schedule read** — does `get_disaster_campaign` show the armed campaign, its stages and the remaining days?
3. **Extreme outlook** — does `get_extreme_outlook` show the calibrated trigger/return interval/band for the named hazard, and refuse an unknown id with the valid list?
4. **Event arrival** — do the staged events actually create on the scheduled days (not earlier/later) and notify the farmer?
5. **Summary** — does `get_events_summary` report stage, magnitude and affected systems without inventing causal impact?
6. **No double-arm** — retrying the arm or reading a disposed campaign does not double-charge or resurrect events.
7. **Ledger** — does the retainer post once and the event consequences (if any) reconcile?
8. **Evidence** — does a fixed-seed campaign show the armed schedule, event days and summary matching, or is the surface cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that the campaign reads reflect the persisted event state. Specifically verify:

- `src/farmbench/engine/events.ts#armDisasterCampaign`, `#armCatalogEvent`, `#startDisasterCampaign`
- `src/farmbench/engine/weather-compound-disasters.ts#compoundDisasterSchedule`
- `src/farmbench/tools/registry/events.ts` — `arm_disaster_campaign`, `get_disaster_campaign`, `get_extreme_outlook`, `get_events_summary`
- `src/farmbench/engine/run-config.ts` — the `disasterCampaign` run-config forwarding
- `src/farmbench/engine/facade.ts` — disallow a stage order / arm-time transient
- Confirm the start day and campaign identity are persisted and read by the event system, not kept only in the response.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the arming and read-back of disaster campaigns/events. Do not audit unrelated weather mechanics beyond what the campaign schedules. Do not weaken a retainer or start-day guard; report the gap instead.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/disaster-campaign-drill-and-events/` under `prompt_results/`. Within it create markdown documents mapping each stage to the observed event state, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-stage notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed campaign exercise showing the observed result.
