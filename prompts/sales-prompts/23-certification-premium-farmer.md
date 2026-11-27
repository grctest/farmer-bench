# Prompt: The certification-premium farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: active certification multiplies sale price while a failed audit must remove it**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — certification applications, audits, transition definitions and decertification.
- `lat.md/marketing-channels.md` — certified channels and the premiums they promise.
- `lat.md/community-welfare.md` — standing effects tied to certification status.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a certified-premium sale is supposed to be able to do.

## 2. Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this certified farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent applies for certification, maintains compliance, passes audits, and verifies that an active certificate raises the cash received while a failed audit removes the premium. It does not audit nutrient math, livestock health or home life; certification-to-price transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether certification value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` show certification status, transition stage and available premium channels before sale?
2. **Application** — call `createCertificationApplication`; is it exposed and does it mutate real state?
3. **Transition definition** — check `ORGANIC_TRANSITIONAL_DEFINITION`; is the transitional status honored by the sale path?
4. **Premium helper** — find live callers of `certificationPremiumPct`; does it multiply a settled price?
5. **Sale resolution** — trace `resolveCertificationSale`; is the premium actually paid through the public tool?
6. **Audit failure** — fail an audit under `--seed 1`; is the certificate revoked and the premium removed on the next sale?
7. **Channel access** — confirm decertification closes premium channels, not merely relabels them.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `certificationPremiumPct` may be advisory while `createCertificationApplication` mutates status without reaching `resolveCertificationSale`. Specifically verify:

- `src/farmbench/engine/certifications.ts#certificationPremiumPct` — find live callers; is it multiplied into cash?
- `src/farmbench/engine/certifications.ts#resolveCertificationSale` — is it wired to the public sale tool?
- `src/farmbench/engine/certifications.ts#createCertificationApplication` — is it exposed and does a failed audit revoke the result?
- `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` — is transitional status honored at settlement?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ecosystem credits, general compliance paperwork or crop fertility except where a certified sale directly changes them. The lens is whether certification premiums are live, observable and correctly settled, including removal on audit failure.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/23-certification-premium-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
