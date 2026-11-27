# Prompt: The identity-preserved-settlement farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — identity preservation, off-type tolerance, refuge and isolation rules.
- `lat.md/marketing-channels.md` — specialty contracts, premiums and documentation requirements.
- `lat.md/catalog-domains.md` — specialty product domains and their saleability.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what an identity-preserved specialty sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this identity-preserved specialty farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent signs a specialty contract, documents cleanout and isolation, samples lots and verifies that a conforming lot earns the capped premium while a failed lot is discounted or rejected. It does not audit general grain marketing, livestock or home life; IP-to-price transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether identity-preserved value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` show specialty contract terms, identity gates and sample status before sale?
2. **Contract and tools** — is `specialtyMarketToolEntries` fully exposed through the dispatcher (sign, document, sample, settle)?
3. **Identity gates** — check `specialtyIdentityGates`; do `cleanoutComplete`, `isolationDistanceMet`, `offTypeToleranceMet` and `refugeComplianceMet` all fail closed?
4. **Premium** — trace `ipPremiumCents` and `identityPreservedSettlementCents`; is the cap enforced in real cash?
5. **Failed lot** — check `FAILED_LOT_DISCOUNT_CENTS_PER_BU`; does a failed gate actually discount or reject the lot?
6. **Gate independence** — fail each gate in turn; every failure must block the premium, not just warn.
7. **Settlement path** — call the specialty settlement tool and confirm cash/receivables reflect the gate outcome.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `ipPremiumCents` and the individual gate helpers may be computed but not gate `identityPreservedSettlementCents`, letting failed lots earn the premium. Specifically verify:

- `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` — does it consume every gate and enforce the cap?
- `src/farmbench/engine/specialty-contracts.ts#ipPremiumCents` — find live callers; is the capped premium paid?
- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` — do failed gates fail closed?
- `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete`, `src/farmbench/engine/specialty-contracts.ts#isolationDistanceMet`, `src/farmbench/engine/specialty-contracts.ts#offTypeToleranceMet`, `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet` — each must block settlement when false.
- `src/farmbench/engine/specialty-contracts.ts#FAILED_LOT_DISCOUNT_CENTS_PER_BU` — is the discount applied to failed lots?
- `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` — are all entries reachable and settled?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit general certification premiums, honey buyer bands or crop fertility except where an IP specialty sale directly changes them. The lens is whether IP gates and settlement amounts are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/25-identity-preserved-settlement-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
