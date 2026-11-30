# Prompt: The pollination-contract-timing farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: rental windows and actual crop flowering must align or settlement collapses to a booking fee**. The purpose is to find out whether this pollination-contract timing model works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Apiary pollination contracts, offers, and settlement.
- `lat.md/events-markets.md` — Contract offers and market timing.
- `lat.md/crops.md` — Crop development and flowering stages.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a pollination-contract-focused apiary is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this honey-focused apiary and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches contract offers, accepts rentals timed to crop bloom, delivers the required hives, and collects full settlement when flowers and rental windows overlap. It does not run crops for sale, cattle, poultry, or greenhouses; crop fields are in scope only as pollination contract targets.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `manage_bees offers`, `inspect_contracts`, `get_field_status`; can the agent see offer windows and crop bloom stages?
2. **Offer generation** — `nextPollinationOffer`; are offers generated with real timing, and from what window?
3. **Acceptance** — `accept_contract`, `ApiaryPollinationContract`, `activePollinationContractColonyIds`, `requiredHivesPerAcre`; is the contract live and tracked?
4. **Timing alignment** — rental window versus actual crop flowering via `stageForGdd`; can the agent tell whether they overlap?
5. **Settlement** — `createApiarySystem` settlement; does aligned flowering pay the full fee?
6. **Booking-fee fallback** — `POLLINATION_BOOKING_FEE_SHARE`; does misalignment really collapse settlement to a booking fee?
7. **Profit** — does a fixed-seed 365-day year reward timing contracts to bloom and punish misaligned rentals, or is settlement insensitive?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/tools/livestock/registry-apiary-contracts.ts#nextPollinationOffer` — does offer generation follow crop flowering or a generic season window?
- `src/farmbench/engine/bees.ts#ApiaryPollinationContract`, `#activePollinationContractColonyIds` — are contracts and assigned colonies tracked correctly?
- `src/farmbench/engine/bees.ts#createApiarySystem` (settlement) — does settlement actually fire and pay out?
- `src/farmbench/engine/bees.ts#POLLINATION_BOOKING_FEE_SHARE` — is the booking-fee fallback applied on misalignment?
- `src/farmbench/engine/phenology.ts#stageForGdd` — is flowering stage actually consulted at settlement time?
- **Check the gap explicitly**: offers appear to follow a nectar-season window rather than crop flowering — confirm whether a contract can settle at full fee without the crop actually flowering.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do offer windows, bloom stages, and settlement risk surface with enabling tools?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the full crop or marketing tech trees except where a crop field is a pollination target and its flowering changes settlement. The lens is whether pollination-contract timing is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/pollination-contract-timing-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`.
- Relevant changed files: `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`.
- Resolved since the matching audit: the profitable timing lens, GDD-projected offers, flowering-gated settlement and booking fee fallback are resolved.
- Remaining high-priority caveat: [Medium] contract acceptance relocates hives for free and offer IDs embed mutable GDD-derived days.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/pollination-contract-timing-farmer/findings-and-fixes.md`.
