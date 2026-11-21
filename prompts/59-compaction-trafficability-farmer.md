# Prompt: The compaction-and-trafficability farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a soil-structure guardian** whose edge is timing and restraint — staying off wet fields, reopening them sooner with drainage, and relieving compaction so roots and trafficability recover. The purpose is to find out whether this narrower structure tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Soil (trafficability, texture drainage, compaction), Tillage strategy and field plans.
- `lat.md/land-water.md` — Drainage (trafficability gains from tile, blowouts).
- `lat.md/enterprise-economics.md` — Varieties and soil grading (compaction uplift pricing).
- `lat.md/weather.md` — Work windows (trafficability in spray/harvest/outdoor statuses).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — tillage and drainage tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a structure-protecting operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this untrafficked farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent checks trafficability before every field pass, waits out wet spells, uses drainage to reopen fields early, and prices compaction relief against its cost. It does not manage fertility, pests, or markets — soil structure is the whole edge, and unlike the tillage-policy farmer it tests the wait-or-go decision rather than the tillage system.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`; does the agent see trafficability, its reason, and texture-driven drainage?
2. **Wait-or-go** — trafficability gating of fieldwork and the cost of waiting versus rutting.
3. **Drainage assist** — tile drainage and outlet settings reopening fields sooner, blowout setbacks.
4. **Tillage interaction** — tillage-system fuel/erosion/residue/compaction multipliers on structure.
5. **Compaction pricing** — compaction uplift costs and their effect on yield and operations.
6. **Windows** — work-window statuses combining smoke, lightning, and trafficability for spray/harvest/outdoor work.
7. **Profit** — does a fixed-seed 365-day year reward patience and punish wet-field traffic through structure and yield, or is trafficability cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block protected soil. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/soil.ts#` (`isTrafficable`, `soilTrafficabilityReason`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `infiltrationCapacityMm`, `hydraulicConductivityMmPerHour`).
- `src/farmbench/engine/tile-drainage.ts#` (`installTile`, `dailyTileDrainageMm`, `drainageTrafficabilityGain`, `drainedWaterloggingFactor`, `tileBlowoutProbability`, `applyTileBlowout`, `repairTileBlowout`, `effectiveDrainageCoefficientMmPerDay`), `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- `src/farmbench/engine/tillage-policy.ts#` (`TILLAGE_POLICIES`, `tillagePolicyFor`), `src/farmbench/engine/work-windows.ts#` (`workWindowForDay`, `assessWorkWindow`, `workWindowAlerts`), `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` (`manage_work_windows`).
- `src/farmbench/tools/registry-work-orders.ts#` — trafficability refusal paths on plant/spray/harvest orders and whether the enabling tool is named.
- `src/farmbench/engine/observe.ts#buildObservation` — do trafficability blocks, drainage state, and window statuses surface with enabling tools before a pass ruts the field?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility, pest control, irrigation scheduling, or marketing except where a trafficability decision directly changes them. The lens is whether soil-structure protection is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/compaction-trafficability-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
