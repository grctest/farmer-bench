# Prompt: The diversified / ancillary-income farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a diversified-income farmer** whose revenue comes from non-traditional enterprises — agritourism, field-to-energy (solar/wind), biogas/digester and digestate, off-farm work, and custom work — rather than from maximizing crop or livestock output. The purpose is to find out whether this narrower diversification tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md` — Diversified enterprises, Ancillary income, insurance gating.
- `lat.md/land-water.md` — Reconsidered land enterprises, Farm utilities/power; `lat.md/finance.md` — capital, obligations and NAV.
- `lat.md/environmental-systems.md` — digester/digestate nutrient return; `lat.md/compliance-trade.md` — non-crop insurance and filings.
- `lat.md/scoring.md` — NAV, structures, dominance guards; `lat.md/tool-catalog.md` — diversification tool group.
- `lat.md/events-markets.md` — contracts and settlement timing.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a diversified enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this diversified farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent hosts seasonal agritourism offerings (with the required non-crop policy), converts a field to solar/wind and settles its annual contract, builds a digester if herd size allows and applies digestate, records ancillary/custom work within caps, and checks NAV/dominance effects. It does not optimize crop yields or animal production except as inputs to these enterprises.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_profit_levers`.
2. **Agritourism** — `offer_agritourism`, season/headcount gates, active non-crop policy above 20 heads, labour postings, standing-scaled gross.
3. **Field-to-energy** — `convert_field_to_energy`, `field.enterpriseUse` stopping crop development, structure/NAV entry, decommissioning liability, `settle_energy_contracts` once per year.
4. **Biogas** — `build_digester` herd-size gate, `settle_biogas_revenue`, `apply_digestate` through the soil nutrient path.
5. **Ancillary/custom work** — `record_ancillary_income`, phase caps, owner-hour conflicts, dominance guard, custom-work margin and late liability.
6. **Monetization and NAV** — do all revenue paths actually post cash, and are structures included in NAV and forced-liquidation haircuts?
7. **Profit** — does a fixed-seed 365-day diversified year beat the cap/dominance guards and produce a positive result?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/diversified-enterprises.ts` (`AGRITOURISM_OFFERINGS`, `hostAgritourism`, `convertFieldToEnergy`, `settleEnergyContracts`, `buildDigester`, `applyDigestate`), `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` — every action registered with usable schema/phase and real state effects.
- `src/farmbench/engine/ancillary-income.ts` (`ancillaryIncomeCents`, `phaseAncillaryCapCents`, `ancillaryDominanceGuard`, `customWorkMarginCents`, `ownerHourConflict`), `src/farmbench/tools/registry/finance.ts#record_ancillary_income`.
- `src/farmbench/engine/non-crop-insurance.ts`, `src/farmbench/tools/registry/insurance.ts` — the agritourism policy gate is reachable and the rejection names its enabling tool.
- `src/farmbench/engine/state/field-state.ts#enterpriseUse`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/soil.ts#applyNutrients` — energy fields stop cropping, structures count toward NAV, digestate actually returns nutrients.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/runner/dispatcher.ts` — status/alerts and enabling tools reach the agent.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the depth of crop/animal production except where an enterprise gates on it (herd size for a digester, fields for energy). Ancillary income is in scope as a priced farm operation, not as a life story.

## 6. Deliverables

Create a new folder named `agent-readiness/diversified-ancillary-income-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
