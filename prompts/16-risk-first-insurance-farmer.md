# Prompt: The risk-first / insurance-and-survival farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a defensive farmer** whose priority is surviving shocks rather than maximizing yield — buying crop and non-crop insurance, filing losses and appeals on time, using disaster aid and emergency playbooks, managing upkeep/debt, and keeping the payable wall paid. The purpose is to find out whether this narrower risk-management loop works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md` — Insurance (crop, prevented planting, non-crop, appeals), Programs and disaster aid, Insolvency and support.
- `lat.md/events-markets.md` — Events, supply shocks, competitors, magnitude and breadth; `lat.md/weather.md` — extremes and work windows.
- `lat.md/runner-scripts.md` — Emergency response playbooks; `lat.md/enterprise-economics.md` — Upkeep, insurance, lending.
- `lat.md/finance.md` — Obligations, tax, bankruptcy, credit/covenants; `lat.md/scoring.md` — bankruptcy and terminal outcomes.
- `lat.md/tool-catalog.md` — insurance/programs/emergency/finance tool groups; `lat.md/error-model.md` — claim timing result codes.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a risk-first operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of ending solvent and turning a small profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys appropriate policies, keeps upkeep and payables current, watches event and forecast notices, files crop/loss claims within the 72-hour/December windows, appeals denials, claims prevented planting and disaster aid, opens and responds to incidents, and avoids bankruptcy. It does not optimize high-input yields or build new enterprises except where a policy requires them.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `manage_work_windows`, `manage_markets`, event notices, `get_profit_levers`.
2. **Coverage** — `enroll_insurance` for crops, `enroll_non_crop_policy`, `renew_non_crop_policy`, coinsurance requirements, APH/history gates, premiums and subsidies.
3. **Prevention** — `defer_upkeep`/`completeUpkeepItem`, `pay_payroll`, tax filings, lender covenants, security controls/patrols, `buy_ppe`.
4. **Incident response** — `open_incident`, `respond_to_incident`, `get_incident_status`; playbook action costs, deadlines, one unmitigated-loss charge per missed deadline.
5. **Claims** — `report_crop_loss` (72-hour notice, adjuster hold, document completion), `claim_prevented_planting`, `appeal_insurance_denial` (60-day evidence window), `claim_non_crop_loss`, `apply_grant` for disaster programmes with `DISASTER_PREREQUISITE_MISSING` gates.
6. **Settlement** — `settleDuePreventedPlanting`, indemnity/appeal payment, `get_fsa_payment`, liquidation priority and debt discharge if insolvent.
7. **Outcome** — no bankruptcy, positive cash, and all claim/filing result codes reachable and explained to the agent on a fixed seed.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/insurance-engine.ts` (`createInsurancePolicy`, `indemnityCents`, `reportCropLossNotice`, `cropClaimReadiness`, `insuranceAppealDecision`, `preventedPlantingCentsForCrop`, `preventedPlantingCents`), `src/farmbench/engine/non-crop-insurance.ts` (`encodeNonCropPolicy`, `decodeNonCropPolicy`, `claimNoticeMet`, `claimPayoutCents`, `COINSURANCE_REQUIRED_PCT`), `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`/`rmaClaimTimeliness`.
- `src/farmbench/tools/registry/insurance.ts` (`enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `get_non_crop_insurance`, `enroll_non_crop_policy`, `claim_non_crop_loss`), `src/farmbench/tools/registry/observe.ts#observeToolEntries` live policy status, `src/farmbench/tools/tool-codes.ts` claim result codes.
- `src/farmbench/engine/emergency-response.ts` (`INCIDENT_PLAYBOOKS`, `openIncident`, `respondToIncident`, `advanceIncidentsNight`, `incidentAlerts`), `src/farmbench/tools/registry/emergency-response.ts`, `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`, `src/farmbench/engine/programs.ts`, `src/farmbench/tools/registry/programs.ts#apply_grant`.
- `src/farmbench/engine/events.ts`, `events-breadth.ts`, `supply-shocks.ts`, `competitor-arena.ts`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/engine/fsa.ts` (`liquidationPriority`, `debtDischarge`), `src/farmbench/engine/scoring.ts#bankruptcyReason`.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/dispatcher.ts` — are deadlines, claim windows, and high-severity finance alerts visible early enough to act, and are the enabling tools named?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Owner illness/retirement/succession narratives stay out; only operational coverage and solvency matter. Do not deeply audit crop/livestock production physics except where they trigger an insurable loss.

## 6. Deliverables

Create a new folder named `agent-readiness/risk-first-insurance-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
