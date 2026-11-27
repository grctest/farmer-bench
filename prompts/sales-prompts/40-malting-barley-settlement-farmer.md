# Prompt: The malting barley settlement farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: protein, moisture and germination specs decide contract versus feed price**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — malting contracts and feed fallback prices.
- `lat.md/crops.md#Crop quality and rotation memory` — how barley quality is formed and remembered.
- `lat.md/catalog-domains.md` — quality bands and contract terms in the catalog.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a malting-barley sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this malting-barley farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent manages nitrogen and timing to hit protein and germination specs, reads the resulting quality, claims a malting contract when in spec and accepts the feed fallback when out of spec. It verifies the premium and discount in posted cash. It does not grow other grains or contract generic corn. The audit is not about whether the farm is broadly profitable; it is about whether malting premium versus feed discount is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation and quality reads expose protein, moisture, germination and malting contract terms?
2. **Quality** — does `maltingBarleyQuality` compute the spec from real crop state, not a displayed label?
3. **Premium constants** — are `MALTING_PREMIUM_CENTS_PER_BU` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU` consumed by a payment?
4. **Settlement** — does `maltingBarleySettlementCents` pay the contract price in spec and the feed price out of spec?
5. **Claim status** — does `maltingContractClaimStatus` gate the claim with a reason the agent can read?
6. **Rotation memory** — does quality carry forward from prior nitrogen and timing decisions in observable state?
7. **Probe** — sell an in-spec and an out-of-spec lot under `--seed 1`; compare the cash delta.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `maltingBarleyQuality` and `maltingContractClaimStatus` may be advisory helpers while `maltingBarleySettlementCents` pays a flat price that ignores protein, moisture and germination. Specifically verify:

- `src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents` — find its live callers and the price it posts.
- `src/farmbench/engine/specialty-contracts.ts#maltingContractClaimStatus` — does the gate reason change eligibility?
- `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` — is this the quality the settlement path reads?
- `MALTING_PREMIUM_CENTS_PER_BU` — is the premium applied to realized cash for an in-spec lot?
- `MALTING_FEED_DISCOUNT_CENTS_PER_BU` — is the discount applied to realized cash for an out-of-spec lot?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nitrogen math or general crop grading except where a malting sale directly changes them. The lens is whether the spec-driven price is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/40-malting-barley-settlement-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
