# Prompt: The nuisance-complaint farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: neighbour nuisance complaints** whose edge is keeping odour, runoff, noise, and trespass from eroding community standing. The purpose is to find out whether this narrower community-relations tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/community-welfare.md` — Community standing and neighbour relations.
- `lat.md/environmental-systems.md` — Waste handling and nuisance sources.
- `lat.md/compliance-trade.md` — Complaint consequences and market terms.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — community and events tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, neighbour complaints and standing, work orders, and the public tool surface are supposed to work, and what a neighbourly operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this community-minded farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches for odour, runoff, noise, and trespass complaints near sensitive neighbours, manages standing, and accounts for price and term effects beyond spray drift. It does not chase crop agronomy, livestock output, or energy — community standing is the whole edge, and this audit specifically tests whether the full complaint taxonomy has real economic consequences or is advisory only.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see neighbour standing, complaint history, and sensitive neighbours?
2. **Taxonomy** — `COMMUNITY_COMPLAINT_KINDS`; are odour, runoff, noise, and trespass all represented, not only spray drift?
3. **Recording** — `recordNeighbourComplaint`, `applyCommunityComplaintEvents`; do events create real complaints?
4. **Standing** — `adjustNeighbourStanding`, `communityStandingMultiplier`; does standing dock translate into economics?
5. **Proximity** — `nearestSensitiveNeighbour`, `wildlifeAlerts`; are complaints spatially and causally plausible?
6. **Price and terms** — do complaints change prices, contracts, or access, beyond a standing number?
7. **Profit** — does a fixed-seed 365-day year reward good neighbourship and punish complaints, or are they cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/community.ts#` (`COMMUNITY_COMPLAINT_KINDS`, `applyCommunityComplaintEvents`) — is the full taxonomy live?
- `src/farmbench/engine/community.ts#` (`recordNeighbourComplaint`, `adjustNeighbourStanding`) — do complaints mutate standing?
- `src/farmbench/engine/community.ts#communityStandingMultiplier` — does standing feed economics and prices?
- `src/farmbench/engine/community.ts#nearestSensitiveNeighbour`, `src/farmbench/engine/wildlife.ts#wildlifeAlerts` — are complaint sources and proximity real?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do complaints and standing surface with enabling tools?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit spray chemistry, nutrient math, or herd output except where a nuisance decision directly changes them. The lens is whether the full complaint taxonomy and its price/term effects are live and consequential, or advisory only.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/community.ts#DRIFT_KIND_MAX_DISTANCE_KM`, `src/farmbench/engine/community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `src/farmbench/engine/community.ts#WATER_SETBACK_NEIGHBOUR_ID`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
- Relevant changed files: `src/farmbench/engine/community.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/community.ts`.
- Resolved since the matching audit: per-neighbour observation history is resolved; the six-kind taxonomy and standing-NAV book remain live.
- Remaining high-priority caveat: [Low] the standing lever is neighbour-gated only and repeat nuisances collapse under a fixed 7-day dedup.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer/findings-and-fixes.md`.
