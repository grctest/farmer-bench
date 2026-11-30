# Prompt: The heat-milk-cold-chain farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: ambient heat and the milk cold chain** — the way ambient heat warms bulk tanks and forces milk dumps, cutting saleable milk and quality. The purpose is to find out whether this narrower dairy cold-chain tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Herds (dairy, milk and quality).
- `lat.md/crops.md` — Yield and harvest (postharvest handling fallback where no food-safety doc exists).
- `lat.md/enterprise-economics.md` — saleable milk, quality discounts and revenue.
- `lat.md/weather.md` — ambient heat and hot days.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — dairy operations tool group, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a protected milk cold chain is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this dairy herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches ambient heat, bulk-tank temperature and cooling capacity, decides when milk must be dumped, and protects saleable milk and quality. It does not run breeding programmes, health campaigns, grain marketing or crop work — the milk cold chain is the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — ambient heat, herd milk status, bulk-tank temperature and cooling capacity; does the agent see cold-chain risk early?
2. **Tank warming** — `dairyTankTick`, ambient heat wiring and temperature rise across the day.
3. **Dump decisions** — `tankDumpNotice`, forced dumps and whether they actually remove saleable milk.
4. **Quality** — quality discounts and how dumped or warmed milk is scored.
5. **Mitigation** — cooling actions and whether they mutate tank state rather than only warn.
6. **Settlement** — milk sales, revenue and the realized cost of dumps.
7. **Profit** — does a fixed-seed 365-day year reward cold-chain management and punish heat-driven dumps through lost milk and quality, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a protected cold chain. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/dairy-operations.ts#` (`dairyTankTick`, `tankDumpNotice`).
- `src/farmbench/engine/livestock-tick.ts` — ambientC wiring: does ambient heat actually reach the dairy tank tick through the nightly pass?
- `src/farmbench/engine/weather.ts#weatherForRunDay` — is the day's heat reaching the dairy operations path?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do tank temperature, dump notices and cooling tools surface with enabling tools before saleable milk is lost?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit heat intake on gains and fertility, winter rationing, or marketing strategy except where the milk cold chain directly changes them. The lens is whether the milk cold chain is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/heat-milk-cold-chain-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`.
- Relevant changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Resolved since the matching audit: WARM_TANK dead code, the cold-chain counterfactual and the alert enabling tool are resolved.
- Remaining high-priority caveat: [Medium] `headWeightedTankTempC` has no live caller yet, so the status dump share is still binary and no action ends a cooler failure.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/heat-milk-cold-chain-farmer/findings-and-fixes.md`.
