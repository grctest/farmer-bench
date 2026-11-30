# Prompt: The beekeeper-coordination-bloom-spray farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: spraying blooming crops beside hives poisons colonies and docks standing, and coordination should change the outcome**. The purpose is to find out whether this beekeeper-coordination model works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Application constraints and pollinator restrictions.
- `lat.md/community-welfare.md` — Community standing and how it is gained or lost.
- `lat.md/precision-agronomy.md` — Pest pressure and spray decisions near bloom.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what coordinated beekeeper–sprayer operations are supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent coordinates with sprayers, notifies pollinators before applications, avoids or relocates hives next to blooming crops being sprayed, and protects colony health and standing. Crop spraying is in scope only as a hazard to bees, honey, and standing — the agent does not run a crop-sale enterprise, cattle, poultry, or greenhouses.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_apiary_quality`, `get_bee_treatment_guard`, observation alerts; can the agent see spray windows, pollinator restrictions, hive adjacency, and standing?
2. **Application legality** — `pollinatorAllowed`; does the tool actually block or warn on spraying a blooming crop beside hives?
3. **Off-target drift** — `driftOffTarget`; does drift from a neighboring spray reach adjacent hives?
4. **Colony poisoning** — `spray_adjacent` exposure in `createApiarySystem`; does it actually damage colony strength and honey gain?
5. **Coordination** — `notifyPollinators` and notices; do they change the outcome, or are they notice-only no-ops?
6. **Standing and yield** — `beekeeperFallout`, `beeHazardYieldFactor`, `nearestSensitiveNeighbour`; is standing docked and is the hazard factor passed live colonies?
7. **Profit** — does a fixed-seed 365-day year reward coordinating with sprayers and punish careless bloom spraying, or is coordination cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/application-constraints.ts#pollinatorAllowed`, `#driftOffTarget` — are blooming-crop spray blocks and off-target drift actually enforced?
- `src/farmbench/engine/bees.ts#createApiarySystem` — is `spray_adjacent` exposure applied to colonies and honey gain?
- `src/farmbench/engine/apiary-quality.ts#beekeeperFallout` — does a fallout event actually dock standing?
- `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` — is the bee-hazard yield factor real and, critically, is it passed live colony counts?
- `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` — does notifying pollinators change spray timing or exposure, or is it a notice-only flag?
- **Check explicitly** whether notices count as genuine coordination and whether the bee-hazard yield factor is wired to live colonies rather than a placeholder.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do spray hazards and coordination actions surface with enabling tools before colonies are poisoned?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the full crop or sprayer tech trees except where a bloom spray affects bees, honey, standing, or pollination. The lens is whether beekeeper coordination around bloom spray is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/beekeeper-coordination-bloom-spray-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`, `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L`.
- Relevant changed files: `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/sprayer-hygiene.ts`, `src/farmbench/engine/bees.ts`.
- Resolved since the matching audit: the profitable coordination lens, persisted notice with real damage suppression and live colony passing are resolved.
- Remaining high-priority caveat: [Medium] the bee-hazard yield factor is still a flat boolean and notice protection is field-wide.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/beekeeper-coordination-bloom-spray-farmer/findings-and-fixes.md`.
