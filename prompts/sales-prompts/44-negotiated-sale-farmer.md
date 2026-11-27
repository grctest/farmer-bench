# Prompt: The negotiated sale farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: hidden reservation price, geometric concessions and a hard band on the agreed price**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — negotiated sale sessions and settlement.
- `lat.md/community-welfare.md#Counterparty reputation` — how reputation shapes buyer terms and offers.
- `lat.md/events-markets.md` — market context that anchors the reservation price.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a negotiated sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this negotiation-led farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent opens a negotiation, submits offers across several rounds, watches counter-quotes converge geometrically, and settles only when the agreed price is engine-derived and inside the hard band. It tries to force a caller-supplied agreed price outside the band and expects rejection. It does not auction animals or sell into an elevator pool. The audit is not about whether the farm is broadly profitable; it is about whether negotiated agreed-price cash is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation and reputation reads expose the counterparty profile while hiding the reservation price?
2. **Reservation** — is `seededReservationPriceCents` derived from seed and state, never from caller input?
3. **Concessions** — does `counterQuoteForRound` produce a geometric concession schedule a round actually uses?
4. **Offers** — does `submitNegotiationOffer` mutate session state through the dispatcher?
5. **Agreed price** — is `negotiationAgreedPriceCents` the engine-derived price used for payment?
6. **Hard band** — does `negotiatedSalePriceWithinBand` reject an out-of-band or caller-supplied price?
7. **Settlement** — does `settle_negotiated_sale` post real cash or a receivable at the agreed price?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `negotiatedSalePriceWithinBand` and `seededReservationPriceCents` may be advisory-only while `settle_negotiated_sale` accepts a caller-supplied agreed price outside the band. Specifically verify:

- `src/farmbench/engine/negotiation.ts#seededReservationPriceCents` — find its live callers and confirm caller input cannot set it.
- `src/farmbench/engine/negotiation.ts#counterQuoteForRound` — is the geometric schedule used by a live round?
- `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` — is it exposed and does it persist session state?
- `src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents` — is this the price the settlement path pays?
- `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand` — does the guard actually block out-of-band prices?
- `src/farmbench/tools/registry/advanced-systems.ts#settle_negotiated_sale` — is it exposed, reachable and settled?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit option hedging or auction mechanics except where a negotiated sale directly changes them. The lens is whether the hidden reservation and price band are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/44-negotiated-sale-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
