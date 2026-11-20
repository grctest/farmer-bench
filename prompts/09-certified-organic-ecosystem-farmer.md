# Prompt: The certified-organic + ecosystem-services farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a certification- and ecosystem-services-driven farmer**. This agent's edge is compliance capital: it certifies a crop enterprise, keeps practice records and an operations logbook, passes audits to earn premiums, and enrolls land in carbon/water/biodiversity and government programs with verification and clawback. The purpose is to find out whether this narrower tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Certifications, Compliance filings, Records and logbooks, Chain audit and verification.
- `lat.md/enterprise-economics.md` — Insurance, Upkeep, lending; `lat.md/marketing-channels.md` — Ecosystem markets, Direct channels.
- `lat.md/information-programs.md` — Programs (FSA/EQIP/CRP, stacking conflicts, deadlines).
- `lat.md/environmental-systems.md` — Manure/nutrient plans, safety; `lat.md/land-water.md` — Reconsidered land enterprises (easements).
- `lat.md/community-welfare.md` — Standing and coop; `lat.md/tool-catalog.md` — certification/compliance/programs/ecosystem tool groups.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a certified + ecosystem-credit operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent applies for certification, logs practices, files log entries, passes an audit, sells a certified crop at a premium, enrolls eligible practices in ecosystem markets, verifies and settles credits, applies for compatible government programs without stacking conflicts, and tracks deadlines/clawbacks. It does not run livestock intensively, process value-added goods, or expand land aggressively except where an easement/practice requires it.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_certifications`, `get_records_status`, `get_ecosystem_markets`, `get_upcoming_obligations`, observation notices/deadlines.
2. **Certification** — `apply_certification`, eligibility/crops covered, transition days, `log_certification_record`, audit firing, suspension, `certificationPremiumPct`.
3. **Records** — `file_log_entry`, `recordsDue`, `operationsLogCoverage`, verification checks accepting `loggedActions`; does filing actually satisfy an inspector?
4. **Certified sale** — harvest/sell via `sell_spot` or direct channel; does `resolveCertificationSale` actually pay the premium only when records are complete?
5. **Ecosystem credits** — `enroll_ecosystem_market`, eligibility gates, `verify_ecosystem_credits`, `settle_ecosystem_credits`, registry fees, permanence clawback, NAV carry.
6. **Programs and filings** — `apply_grant`, `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, FSA enrollment/payment days, acreage reports.
7. **Profit** — can a fixed-seed 365-day year actually net premiums + credits + payments above the compliance and record-keeping costs?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/certifications.ts` (`createCertificationApplication`, `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification`, `certificationDaysRemaining`, `certificationCoversCrop`, `certificationPremiumPct`, `resolveCertificationSale`, `certificationRecordsComplete`) and `src/farmbench/tools/registry/certification.ts` (`apply_certification`, `log_certification_record`, `get_certifications`) — schemas, phases, and that the premium is on the live sale path.
- `src/farmbench/engine/operations-log.ts` (`fileOperationsLog`, `recordsDue`, `operationsLogCoverage`, `operationsLogAlerts`, `MAX_OPERATIONS_LOG_ENTRIES`), `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `src/farmbench/tools/registry/records.ts` (`file_log_entry`, `get_records_status`), `src/farmbench/engine/commands.ts#executeCommand`.
- `src/farmbench/engine/ecosystem-markets.ts` (`ecosystemPracticeEligible`, `ecosystemCreditUnits`, `verifyEcosystemCredits`, `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemCreditPaymentCents`, `ecosystemRegistryFeeCents`, `ecosystemPermanenceClawback`, `ecosystemNavCents`) and `src/farmbench/tools/registry/advanced-systems.ts` (`enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `get_ecosystem_markets`) — note the duplicate tool registrations in that file and check they are not shadowing.
- `src/farmbench/engine/programs.ts` (`programApproved`, `programStackingConflict`, `fsaEligibility`, `FSA_ENROLMENT_DEADLINE_DAY`, `FSA_PAYMENT_DAY`, `postFsaArcPlc`, `allocateExtendedPrograms`, `crpEnrollmentEffects`), `src/farmbench/engine/disaster-aid.ts`, `src/farmbench/tools/registry/programs.ts#apply_grant`, `src/farmbench/tools/registry/finance-filings.ts`.
- `src/farmbench/engine/compliance.ts` (`sweepComplianceFilings`, `auditComplianceFilings`), `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/error-model`/`tool-codes.ts` — rejection codes are stable and actionable from the agent's view.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit the depth of crop agronomy, livestock, or machinery beyond what a certification/practice record requires. The lens is whether compliance and credit systems are reachable, auditable, and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/certified-organic-ecosystem-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
