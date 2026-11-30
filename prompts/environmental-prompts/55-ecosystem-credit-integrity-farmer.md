# Prompt: The ecosystem-credit-integrity farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: ecosystem credit integrity** whose edge is earning carbon, water-quality, and biodiversity credits that reflect real stewardship rather than paper enrollment. The purpose is to find out whether this narrower ecosystem-services tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — Ecosystem credit channels and enrollment.
- `lat.md/environmental-systems.md` — Stewardship practices that generate credits.
- `lat.md/community-welfare.md` — Standing and credit-adjacent outcomes.
- `lat.md/validity.md` — What the simulation actually validates and settles.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — ecosystem and land tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, enrollment and verification, work orders, and the public tool surface are supposed to work, and what an ecosystem-credit operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this stewardship-credible farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent enrolls land enterprises, accrues and verifies credits, and accounts for permanence clawbacks, expiry, and NAV. It does not chase crop yields, livestock, or commodity grain marketing — credit integrity is the whole edge, and this audit specifically tests whether credits require real stewardship and settle, or are paper-only enrollment.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see enrolled enterprises, credit balances, verification, and NAV treatment?
2. **Enrollment** — `enrollLandEnterprise`; can the agent enroll land and does it mutate state?
3. **Accrual** — `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemCreditUnits`, `ecosystemCreditPaymentCents`; do credits accrue and pay from real acres?
4. **Verification** — `verifyEcosystemCredits`, `verifyEcosystemCreditsForYear`; are credits checked against practice?
5. **Permanence and expiry** — `ecosystemPermanenceClawback`, `expireEcosystemRecords`; do credits actually get clawed back and expired, with live callers?
6. **NAV** — `ecosystemNavCents`; do credits enter NAV or remain off the balance sheet?
7. **Profit** — does a fixed-seed 365-day year reward real stewardship and punish paper-only enrollment, or are credits cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/ecosystem-markets.ts#` (`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemCreditUnits`, `verifyEcosystemCredits`) — do credits accrue and verify?
- `src/farmbench/engine/ecosystem-markets.ts#` (`verifyEcosystemCreditsForYear`, `ecosystemCreditPaymentCents`) — is verification tied to a year and a payment?
- `src/farmbench/engine/ecosystem-markets.ts#` (`ecosystemPermanenceClawback`, `expireEcosystemRecords`, `ecosystemNavCents`) — explicitly check whether the clawback and expiry helpers have live callers in the season loop; an uncalled helper is paper-only.
- `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` — is enrollment a real state change gated by practice?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do credit status and enrollment tools surface with enabling schemas?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop agronomy detail, livestock, or general commodity marketing except where an ecosystem-credit decision directly changes them. The lens is whether ecosystem credits reflect real stewardship and are live and consequential for payment and NAV, or paper-only.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`, `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
- Relevant changed files: `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/ecosystem-markets.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/tools/registry/certification.ts`.
- Resolved since the matching audit: clawback and expiry callers re-verified live; rate/accrual, practice-gated enrollment and NAV inclusion persist.
- Remaining high-priority caveat: [Medium] the counterfactual is a traceability proxy and settlement still keys on a free-text note marker.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer/findings-and-fixes.md`.
