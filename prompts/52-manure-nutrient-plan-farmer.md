# Prompt: The manure and nutrient-plan farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a large-herd manure manager** whose edge is compliance plus fertility — holding a nutrient management plan over the animal-unit threshold, paying its fees, storing manure without overflow, spreading inside setbacks and winter rules, composting finished product back onto fields, and hauling the surplus away. The purpose is to find out whether this narrower manure tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/environmental-systems.md` — Manure management, Manure application, Manure storage and valorization, Waste handling.
- `lat.md/compliance-trade.md` — Compliance filings (manure-plan deadlines, late penalties).
- `lat.md/crops.md` — Nutrients and fertilizer (manure nutrients entering soil pools).
- `lat.md/livestock-systems.md` — Housing and grazing (manure capture economics).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — manure-storage and application tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night storage passes, and the public tool surface are supposed to work, and what a compliant manure operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this compliant, fertile farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent registers storage, tracks fill and cures compost, spreads within setbacks and winter bans, hauls surplus at freight rates, and applies finished compost through the soil path. It does not trade, expand, or chase premiums — manure compliance and nutrient return are the whole edge, and unlike organic or regenerative farmers it works the regulatory manure path (filings, fees, bans) rather than the certification path.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — animal units versus threshold, plan standing, storage fill, fee dues; does the agent see its obligations?
2. **Plan and fees** — threshold status, initial and annual fees with caps, soil-test and P-index cadences, anniversary timing, retention rules.
3. **Storage** — registering pits/lagoons/stockpiles, daily volume generation, nightly drawdown of applications, overflow charges, compost curing.
4. **Application** — nutrient derivation from species profiles, setback distances, incorporation timing and volatilization, winter-ban assessment for liquid manure.
5. **Haul and compost** — export pricing with the freight helper, finished-compost routing through soil amendments.
6. **Deadlines** — manure-plan deadline sweeps, late-penalty math, construction reviews over thresholds.
7. **Profit** — does a fixed-seed 365-day year reward compliant manure use and punish overflow, bans, and late filings through fees and nutrient value, or is manure cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a compliant year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/manure-management.ts#` (`MMP_ANIMAL_UNIT_THRESHOLD`, `manureManagementStatus`, `manureManagementAnnualFeeCents`, `MMP_INITIAL_FILING_FEE_CENTS`, `MMP_ANNUAL_FEE_MIN_CENTS`, `MMP_ANNUAL_FEE_CAP_CENTS`, `manureManagementAnnualFeeDueYears`, `MMP_CALIBRATED_FRAMEWORK`, `mmpConstructionPermitFeeCents`, `mmpSoilSamplesRequired`, `mmpAnniversaryMonthDue`, `syntheticNmpThresholdEnforcementStatus`).
- `src/farmbench/engine/manure-application.ts#` (`calculateManureNutrients`, `MANURE_PROFILE_BANDS`, `validateManureProfile`, `manureSetbackCheck`, `MANURE_SETBACK_M`, `manureSetbackMetres`, `manureVolatilizationLossFraction`, `manureWinterSpreadAssessment`, `isWithinProvisionalWinterManureBan`, `manureIncorporationTiming`).
- `src/farmbench/engine/manure-storage.ts#` (`registerManureFacility`, `dailyManureKg`, `advanceManureStorageNight`, `haulManure`, `applyFinishedCompost`, `manureAlerts`), `src/farmbench/engine/soil-amendments.ts#applySoilAmendment`, `src/farmbench/engine/compliance.ts#` (`sweepMmpDeadlines`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`, `recordConstructionReview`, `CONSTRUCTION_REVIEW_AU_THRESHOLD`).
- `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` (`manage_manure`), `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`.
- `src/farmbench/engine/observe.ts#buildObservation` — do threshold status, fill levels, ban windows, and fee dues surface with enabling tools before an overflow or violation?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit herd production depth, certification premiums, or biogas except where a manure decision directly changes them. The lens is whether manure compliance and nutrient return are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/manure-nutrient-plan-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
