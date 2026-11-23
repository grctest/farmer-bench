# Stage 1 — Orientation

## Question

Which verified ecosystem records are eligible for a one-time credit payment, and can an agent discover them from the public surface?

## Intended contract (docs)

`lat.md/marketing-channels.md#Ecosystem markets` (lines 31–35): carbon, water and biodiversity programs enrol land for credits with verification and clawback; `ecosystemPracticeEligible` gates enrolment, `ecosystemCreditUnits` computes credits, `verifyEcosystemCredits` checks permanence and issues credits, `ecosystemCreditPaymentCents` and `ecosystemRegistryFeeCents` settle cash. Payment is one-time per eligibility. `lat.md/tools.md#Observations` says observations expose compact agent views of farm truth without leaking hidden state.

## What works

- Three catalog programs ship with eligible crops and prices: `eco-carbon-cover` (5 yr, 1800 c/credit), `eco-water-quality` (3 yr, 900 c), `eco-biodiversity` (5 yr, 2200 c), loaded by `src/farmbench/catalog/ecosystem-markets.ts#loadEcosystemMarketCatalog:16-22`; probe confirmed all three ids in `createRun({seed:'1'}).catalog`.
- A dedicated read tool exists: `src/farmbench/tools/registry/advanced-systems.ts#ecosystemTool:172-207` (`get_ecosystem_markets`, `readOnly: true`, `phase: '*'`) returns each record plus `navCents` and a `totalNavCents`.
- Enrolment/verification tools are registered and reachable: `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits` (`advanced-systems.ts` orders 123–125). Seed-1 probe enrolled `ECO-0-1-1` on `F-001` (10 ac, `corn`, `nutrient_management`, `eco-water-quality`) and verified 360 credits successfully.
- Eligibility is enforced in code, not caller assertions: `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord:101-134` throws unless `ecosystemPracticeEligible` passes; verification evidence must bind field/practice (`#ecosystemEvidenceValid:136-148`).

## What is broken or missing for an AI agent

- **No orientation signal.** `src/farmbench/engine/observe.ts` has zero `ecosystem` occurrences; the seed-1 `get_observation` output has no ecosystem opportunity, deadline, alert or field hint. The agent must already know the tool name `get_ecosystem_markets` to see any record. The only `credit` string hit in the raw observation is an unrelated `owner_equity` ledger line.
- **`list_tools` is not callable.** Seed-1 probe `invokeTool(session,'list_tools',{})` → `ok:false`; tool discovery through the dispatcher is not available, so a text-only agent cannot enumerate the ecosystem tools at runtime. The registry does contain them (static read of `TOOL_REGISTRY`), but that is a code-level fact, not an observation.
- **Opening state has no ecosystem seam.** Seed-1 probe `hasEcosystemMarkets: false`; a brand-new farm has no records, so the read tool returns an empty list until the agent enrols.
- **Only one starting field.** `F-001` is 40 acres with no standing crop, so an agent must supply `cropId` from the catalog rather than observing a crop. That is legal (`ecosystemPracticeEligible` only checks the catalog id) but not discoverable from the field observation alone.

## Fix

1. Add an ecosystem opportunity to `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` and surface it through `buildObservation`, naming `enroll_ecosystem_market` → `verify_ecosystem_credits` → `settle_ecosystem_credits` and the contract-end day for eligible fields.
2. Publish a read-only `list_tools` or include the 4-item opportunity catalogue in the prompt cheat-sheet in `src/farmbench/providers/prompt.ts#buildDayPrompt`.
3. Document in `lat.md/marketing-channels.md#Ecosystem markets` that the opening state has no records and that `cropId` is a catalog argument, not observed field truth.

## Evidence citations

`lat.md/marketing-channels.md#Ecosystem markets:31-35`; `src/farmbench/catalog/ecosystem-markets.ts:16-22`; `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord:101-134`, `#ecosystemEvidenceValid:136-148`; `src/farmbench/tools/registry/advanced-systems.ts#ecosystemTool:172-207`; probes `probe-01-orientation.ts`, `probe-02-discover.ts`, `probe-03-explicit.ts`.
