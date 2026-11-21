# Prompt: The worker-safety and PPE farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an injury-prevention manager** whose edge is a healthy crew — certifying operators, stocking PPE, managing heat and ergonomic exposure, gating bin entries, and keeping workers-comp costs down. The purpose is to find out whether this narrower safety tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/environmental-systems.md` — Worker safety (certifications, hazard rates, incidents, bin entry, heat/ergonomics).
- `lat.md/compliance-trade.md` — Employment compliance and PPE (filings, protective equipment pricing).
- `lat.md/machinery-labor.md` — Hiring/morale/comp (workers-comp premiums and claims), Labor (injuries, pay).
- `lat.md/community-welfare.md` — Owner wellbeing and work capacity (exposure, injury cause, blocked capabilities).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — labor/safety/compliance tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night injury rolls, work orders, and the public tool surface are supposed to work, and what a safe crewed operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this zero-harm farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent certifies operators for dangerous work, stocks PPE, rotates crews out of heat and repetitive strain, gates confined-space bin entries, and files employment paperwork on time. It does not manage agronomy, trade, or expand — crew health is the whole edge, and unlike crew-development farmers it tests protection rather than skill building.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_safety_status`; does the agent see required certifications, worker coverage, incidents, and notices?
2. **Certification** — safety certificates gating dangerous assignment, certified-rate hazard multipliers, exam paths.
3. **PPE** — buying and stocking protective equipment and its measurable effect on Night injury rolls for workers and owner.
4. **Heat and ergonomics** — live-temperature heat injury factors, repetitive-work strain hazards, rest and rotation.
5. **Bin entry** — confined-space gates, denied entries, dust/fire risk readouts, permits and incident records.
6. **Employment** — minimum-wage and guest-worker filings, lateness penalties, workers-comp premiums and claims.
7. **Profit** — does a fixed-seed 365-day year reward safety spend and punish exposure through injuries, claims, and lost labour, or is safety cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a safe year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/safety.ts#` (`SAFETY_CERTIFICATIONS`, `evaluateWorkSafety`, `safetyHazardRate`, `recordSafetyIncident`, `SAFETY_INSPECTION_INTERVAL_DAYS`, `safetyInspectionDue`, `certifiedRateMultiplier`), `src/farmbench/engine/safety-system.ts#` (`heatInjuryFactor`, `ergonomicInjuryRate`).
- `src/farmbench/engine/bin-entry.ts#` (`binEntryAllowed`, `binDustFireRisk`, `recordBinEntry`), `src/farmbench/engine/drying.ts#binEntryAllowed`.
- `src/farmbench/engine/labour-compliance.ts#` (`LABOUR_FILING_REQUIREMENTS`, `fileLabourFiling`, `advanceLabourComplianceNight`, `buyPPE`, `ppeHazardFactor`), `src/farmbench/engine/labour-management.ts#` (`workersCompPremiumCents`, `workersCompClaimCents`).
- `src/farmbench/engine/owner-exposure.ts#` (`appendOwnerExposure`, `ownerExposureHazard`, `consumeOwnerExposure`), `src/farmbench/engine/wellbeing-system.ts#` (`ownerInjuryProbability`, `SUSTAINABLE_DAILY_HOURS`, `REST_DAY_AFTER_DAYS`, `heroScheduleDetected`, `slipRate`).
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do certification gaps, PPE stock, heat/strain exposure, and filing deadlines surface with enabling tools before an injury or fine lands?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit skill training, hiring-market depth, agronomy, or marketing except where a safety decision directly changes them. The lens is whether injury prevention is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/worker-safety-ppe-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
