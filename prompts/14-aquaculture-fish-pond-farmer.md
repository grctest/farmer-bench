# Prompt: The aquaculture / fish-pond farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a fish-farmer** running a bounded pond cycle — build, stock, harvest, and sell fish — with no other farm enterprise except what the pond needs. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. The docs describe this as a bounded, provisional-price cycle, so it is a high-value test of whether a self-contained enterprise is actually usable by an agent.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Routine procedures (the fish-pond cycle is documented here alongside shearing).
- `lat.md/enterprise-economics.md` — Ancillary income and diversified enterprises; `lat.md/catalog-domains.md` and `lat.md/catalog.md` — provisional catalog and prices.
- `lat.md/finance.md` — capital postings and NAV; `lat.md/marketing-channels.md` — sale paths; `lat.md/tool-catalog.md` — diversification tool group.
- `lat.md/events-markets.md` — prices and shocks; `lat.md/state-model.md` — optional seams and active domains.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a fish-pond enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this pond and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent builds a pond, stocks fingerlings, waits through the growth window, harvests, and sells fish at the published provisional prices. It does not run livestock herds, crops, bees, or processing lines.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_enterprise_status`, `get_profit_levers`, observation notices; can the agent even discover that fish ponds exist?
2. **Build** — the pond-build path and its capital/NAV posting; land/field requirement; prerequisite tool names in any rejection.
3. **Stocking** — fingerling purchase/stock tool, quantity caps, water/power/season gates; is the enabling tool discoverable?
4. **Growth window** — any nightly/day progression; does it fit in 365 days, and does an agent need to do anything to keep the pond viable?
5. **Harvest** — harvest tool, yield/quantity, labor requirement.
6. **Sale** — `sellFish` and any public tool that reaches it; provisional price source in the catalog; does cash actually post?
7. **Profit** — does a fixed-seed 365-day pond cycle produce a positive result after build and fingerling costs, or is it a dead end?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/animal-enterprises.ts` (`buildFishPond`, `stockFishPond`, `harvestFishPond`, `sellFish`) — every step exists, is importable, and mutates real state rather than only recording an intent.
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` — whether any fish action is actually registered as an agent tool; if not, identify the missing tool entries and schemas.
- `src/farmbench/catalog/provisional.ts`, `src/farmbench/catalog/data/...` provisional price entries — prices are real catalog data, not dead constants.
- `src/farmbench/engine/active-domains.ts` (`hasDomain`, `activeDomains`, `domainCapabilityMap`), `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/advanced-systems-state.ts` — the pond seam is validated and activated from state presence.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — pond structures/NAV are included; `src/farmbench/engine/observe.ts#buildObservation` — pond status/alerts reach the agent.
- `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/tools/registry.ts#providerVisibleTools` — any registered pond tools are visible and have usable schemas.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit livestock, crop, or processing depth except where a pond prerequisite depends on them.

## 6. Deliverables

Create a new folder named `agent-readiness/aquaculture-fish-pond-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
