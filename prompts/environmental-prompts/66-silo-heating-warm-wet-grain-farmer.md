# Prompt: The silo-heating warm-wet-grain farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: warm wet grain self-heats in bins, with a lower threshold for oilseed and a nightly bushel loss rather than a notice**. Bin-dust-fire covers smoke damage; this is the heating-loss path itself.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Yield and harvest` — stored grain moisture and shrink.
- `lat.md/machinery-labor.md#Machinery, labor, and stores` — storage assets and night effects.
- `lat.md/weather.md#Daily weather` — ambient warmth that drives heating.
- `lat.md/environmental-systems.md#Environmental readiness integration` — event proposals.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to grain and oilseed lots held in bins.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the storage readout expose lot moisture, temperature, wet-holding hours and the heating flag before the Night pass?.
2. **Threshold** — does `siloHeatingRisk` apply the shared grain threshold and the lower oilseed threshold from state?.
3. **Night loss** — does `siloHeatingLossBu` debit bushels once per affected night rather than only emitting a risk alert?.
4. **Mitigation** — does aeration or drying change the persisted conditions enough to clear the heating flag?.
5. **Profit** — does a fixed-seed warm wet year show a real bushel loss versus an aerated counterfactual, with the event gate matching the risk predicate?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the `silo_heating` event is proposed but may not roll; verify that the notice and the loss predicate cannot disagree. Specifically verify:

- `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots`, `src/farmbench/engine/storage-logistics.ts#siloHeatingLossBu` — that heating is priced from lot state.
- `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/observe-views-slices.ts` — that oilseed differs and the alert matches the loss.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`.
- Relevant changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Resolved since the matching audit: notice-only loss, the oilseed threshold in the loss predicate and alert publication are resolved.
- Remaining high-priority caveat: [High] the Night predicate still falls back to a provisional 25 C for lots without a recorded grain temperature.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer/findings-and-fixes.md`.
