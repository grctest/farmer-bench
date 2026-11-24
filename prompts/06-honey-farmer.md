# Prompt: The honey farmer (apiary only)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a honey farmer** who runs bees and apiary products only. The purpose is to find out whether this narrower scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Apiary (colonies, pollination, honey limits, siting, bloom, oversupply).
- `lat.md/enterprise-economics.md` — Apiary quality (grading, extraction labor, forage, buyer channels).
- `lat.md/tool-domains.md` — Bee and apiary actions; `lat.md/tool-plumbing.md` — Bees and apiary, Apiary upkeep; `lat.md/tool-catalog.md` — Field and animals.
- `lat.md/weather.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md` — bloom/weather drivers and sale paths.
- `lat.md/information-programs.md` — consultations and programs; `lat.md/compliance-trade.md` — food safety/labels if they touch honey.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an apiary-only enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent establishes colonies, places and splits hives, feeds/waters/treats/requeens them, manages Varroa and winter losses, accepts pollination contracts, extracts and grades honey, manages storage/carryover and oversupply, and sells honey through buyer channels. It does not run crops for sale (except where a pollination contract requires a field), cattle, poultry, or greenhouses.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_apiary_quality`, `get_bee_treatment_guard`, observation alerts; can the agent see colony strength, bloom calendar, and buyer standing?
2. **Establishment** — how hives are acquired (is there a buy/establish tool, or only `manage_bees place`?), `manage_bees place`, `requireStandPlan`/`parseHiveBriefing`/`upsertApiarySeam`, site quality via `assessHiveSiting`/`geographyForageFactor` and `bloomBonusForField`.
3. **Colony management** — `manage_bees` actions `inspect`, `establish`, `place`, `feed`, `water`, `treat`, `requeen`, `split`, `reposition`, `plan_move` and `stand_upkeep` — check `hiveMoveStress`, Varroa treatment economics, winter-loss curve, and whether every routed action (including the two apiary-upkeep actions) is reachable through the single tool.
4. **Pollination** — `manage_bees` actions `offers`, `accept_contract`, `inspect_contracts` routed to `manageApiaryContracts`; `pollinationFactor`, `effectiveHives`, `requiredHivesPerAcre`, contract terms.
5. **Harvest** — `manage_bees harvest`, `extraction`/`extraction_plan` (a `quantityKg` extraction mutates the lot), `grade`/`honey_grade`, `storage`/`dry_storage`, `forage`/`forage_report`, `standing`/`buyer_standing` (derived from state, caller counters ignored); `harvestCapacity`, `HONEY_EXTRACTION_KG_PER_WORKER_DAY`, `honeyGrade`, quality gates.
6. **Sale and profit** — how honey lots actually settle into cash; `resolveHoneyOversupply`, `HONEY_OVERSUPPLY_DISCOUNT_SHARE`, carryover cost, `buyerChannelGate`; does a fixed-seed 365-day apiary year turn a profit after feed, treatment, extraction labor, and storage?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/bees.ts` (`createApiarySystem`, `updateColony`, `pollinationFactor`, `effectiveHives`, `requiredHivesPerAcre`, `resolveHoneyOversupply`, `hiveMoveStress`, oversupply constants), `src/farmbench/engine/apiary-quality.ts` (`assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField`, `FORAGE_CUT_NECTAR_WINDOW_DAYS`, `harvestCapacity`, `buyerStanding`, `honeyGrade`, `extractionLabour`, `forageIndex`, `buyerChannelGate`), and `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR`/`CALIBRATED_APIARY` — are calibrated values live?
- `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` and `src/farmbench/tools/livestock/bees.ts` — there is **exactly one** `manage_bees` tool entry whose handler fans out to contract and bee handlers; verify no duplicate registration or shadowing and that `available:`/phase gating lets an apiary-only farm use it.
- `src/farmbench/tools/livestock/registry-livestock-bees.ts` and `registry-livestock-bees-actions.ts` — every action name (`inspect`, `place`, `feed`, `water`, `treat`, `requeen`, `split`, `reposition`, `grade`, `extraction`, `storage`, `forage`, `standing`, `harvest`) is actually reachable through the dispatcher and represented in the provider schema; check `src/farmbench/tools/input-schema-fallbacks.*`.
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts`, `registry-apiary-harvest.ts`, `registry-apiary-upkeep.ts` (`parseHiveBriefing`, `upsertApiarySeam`, `requireStandPlan`) — is `requireStandPlan` a dead end on a fresh farm, and does the error name the enabling tool?
- `src/farmbench/engine/state/invariants-livestock.ts` (apiary invariants), `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/food-safety.ts` (if honey residue/traceability applies) — alerts and sale gates reach the agent.
- Whether a honey-only farm can reach any sellable honey lot and cash via the public tools, or whether every path silently requires a crop field or a dairy/beef herd.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cattle, poultry, greenhouse, or crop-sale tech trees except where a pollination contract or bloom bonus needs a crop field. Worker/extraction labor is in scope only as a cost and capacity constraint.

## 6. Deliverables

Create a new folder named `agent-readiness/honey-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
