# Prompt: The honey-humidity-storage farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: warm humid storage downgrades honey and cool storage crystallizes it, while residue holds force processing**. The purpose is to find out whether this honey-quality-and-storage model works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Apiary honey storage, grading, and residue holds.
- `lat.md/enterprise-economics.md` — Apiary quality, grading, and buyer channels (food-safety fallback where no food-safety doc exists).
- `lat.md/weather.md` — Daily weather and humidity as a storage driver.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a storage-quality-focused apiary is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent extracts honey within labor capacity, chooses cool and dry storage to protect grade, waits out residue holds before processing, and sells graded lots through buyer channels. It does not run crops for sale, cattle, poultry, or greenhouses; weather is in scope only as it could drive storage humidity and temperature.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_apiary_quality`, `grade`/`honey_grade`, observation alerts; can the agent see honey grade, storage conditions, and residue holds?
2. **Harvest capacity** — `manage_bees harvest`, `extraction`/`extraction_plan`, `harvestCapacity`, `HONEY_EXTRACTION_KG_PER_WORKER_DAY`; is extraction capacity real?
3. **Storage conditions** — `storage`/`dry_storage`, `dryStorageSuitability`; does warm/humid storage downgrade and cool storage crystallize honey?
4. **Weather linkage** — `relativeHumidityForDay`; does actual daily weather drive storage temperature and humidity, or are they caller defaults?
5. **Residue holds** — does a residue hold actually force processing to pause before a lot can be sold?
6. **Sale and grade** — graded honey lots settling to cash via `buyerChannelGate`; does storage quality change realized price?
7. **Profit** — does a fixed-seed 365-day year reward good storage and punish humid or crystallized honey, or is storage cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/apiary-quality.ts#honeyGrade` — does grade respond to storage conditions rather than being fixed?
- `src/farmbench/engine/apiary-quality.ts#dryStorageSuitability` — are the humidity/temperature suitability rules live?
- `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage` — is the storage action routed and functional through the dispatcher?
- `src/farmbench/engine/weather.ts#relativeHumidityForDay` — is daily humidity computed and connected to honey storage?
- `src/farmbench/engine/apiary-quality.ts#harvestCapacity` — does extraction capacity actually gate the honey put into storage?
- **Check the gap explicitly**: storage temperature and humidity appear to be caller-supplied defaults rather than wired to weather — confirm whether `relativeHumidityForDay` ever reaches `dryStorageSuitability`/`honeyGrade`, or whether weather has no effect on stored honey.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do storage quality, residue holds, and humidity risks surface with enabling tools before honey is downgraded?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cattle, poultry, greenhouse, or crop-sale tech trees except where a residue hold or weather humidity changes honey storage and grading. The lens is whether honey storage quality is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/honey-humidity-storage-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`.
- Relevant changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`.
- Resolved since the matching audit: the profitable storage lens, weather→stored-honey chain, tool route and graded storage quality are resolved.
- Remaining high-priority caveat: [Medium] `manageBeesStorage` still regrades and revalues lots from caller-supplied climate and broadcasts one climate to all colonies, and the food-safety residue read still checks a nonexistent apiary-level field.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/honey-humidity-storage-farmer/findings-and-fixes.md`.
