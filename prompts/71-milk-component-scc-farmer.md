# Prompt: The milk-component and SCC farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a milk-quality specialist** whose edge is components — deriving fat and protein, holding somatic-cell counts inside premium gates, and keeping the bulk tank cold so no load is ever dumped. The purpose is to find out whether this narrower dairy-quality tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Dairy and processing (lactation curves, components, SCC, tank ticks, dry-off).
- `lat.md/livestock-systems.md` — Preventive herd health (SCC tests, diagnostics).
- `lat.md/marketing-channels.md` — Direct channels and sale paths for milk lots.
- `lat.md/compliance-trade.md` — Food safety (withdrawal gates on treated milkers).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — dairy and diagnostics tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night dairy passes, and the public tool surface are supposed to work, and what a premium-milk herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this premium-milk herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent manages lactation curves and dry-offs, tests SCC, protects the cold chain, and sells component-priced milk. It does not select genetics, formulate rations, or process dairy — milk quality is the whole edge, and unlike the general dairy farmer it tests components, SCC gates, and tank discipline rather than volume.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — lactation state, component levels, SCC, tank temperature; does the agent see quality before sale?
2. **Lactation** — daily milk from lactation curves, 305-day lactations with dry-off timing.
3. **Components** — fat/protein derivation and component pricing against class bases and gates.
4. **SCC** — cell-count discounts, premiums, and rejection thresholds with diagnostic testing.
5. **Cold chain** — tank ticks, temperature modelling, and dump notices on failed cooling.
6. **Sale** — raw-milk lot minting and component-priced settlement with withdrawal gates on treated milkers.
7. **Profit** — does a fixed-seed 365-day year reward component quality and punish high SCC and warm tanks through price and dumps, or is quality cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block premium milk. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/dairy-operations.ts#` (`dailyMilkKg`, `lactationCurveFraction`, `milkGrade`, `shouldDryOff`, `deriveMilkComponents`, `milkComponentPricing`, `milkSccDiscountFactor`, `dairyTankTick`, `tankDumpNotice`).
- `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY` (`woodLactationYieldLbPerDay`, `sccPriceAdjustmentCentsPerCwt`, `dairyDryOffDue`, 3.1%/3.8% gates, Class III bases).
- `src/farmbench/engine/herd-health-programme.ts#` SCC diagnostics routing; `src/farmbench/engine/livestock-health.ts#` withdrawal gates on milkers (`matchingWithdrawalActive`).
- Dairy tools (`manage_livestock` collect with `unit: 'kg'`, diagnostics, dry-off actions) — do they mint gate-valid raw-milk lots the value-added processor accepts?
- `src/farmbench/engine/observe.ts#buildObservation` — do component levels, SCC bands, and tank-temperature warnings surface with enabling tools before a load is discounted or dumped?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit genetics, ration formulation, processing lines, or direct marketing except where a milk-quality decision directly changes them. The lens is whether component and SCC quality are live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/milk-component-scc-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
