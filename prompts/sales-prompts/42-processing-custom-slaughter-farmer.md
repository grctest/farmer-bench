# Prompt: The processing custom slaughter farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: dressing yields, welfare multipliers, slots and fourteen-day receivables; the advertised acceptance helper may be unwired**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — custom slaughter, processor slots and receivables.
- `lat.md/livestock.md` — herds, dressing yields and welfare at processing.
- `lat.md/compliance-trade.md` — welfare and food-safety requirements for acceptance.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a custom-slaughter sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this processor-linked livestock farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent sends an animal to processing with `send_to_processing`, checks the queue and acceptance, and waits for the fourteen-day receivable to convert to cash. It tries a delivery outside available slots and expects a rejection citing the enabling tool. It does not sell live animals at auction or run a dairy. The audit is not about whether the farm is broadly profitable; it is about whether processing receivables and dressed value are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation and livestock reads expose processor slots, queue depth and dressed-value terms?
2. **Send tool** — is `send_to_processing` exposed, reachable and mutating herd and delivery state?
3. **Acceptance helper** — does `processorDeliveryAcceptance` have any live caller, or is the advertised helper unwired?
4. **Slots** — does `processorDeliverySlots` actually constrain how many deliveries can be booked?
5. **Queue** — is `get_processor_queue` observable and does queue depth change when a load is sent?
6. **Yield and welfare** — do dressing yield and welfare multipliers change the dressed value posted as a receivable?
7. **Settlement** — does `settleDueProcessing` convert the fourteen-day receivable into real cash?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `processorDeliveryAcceptance` may be published with no live caller, so acceptance is never checked and slot limits and receivables never bind. Specifically verify:

- `src/farmbench/tools/registry/markets.ts#send_to_processing` — is it exposed and does it mutate delivery state?
- `src/farmbench/engine/market-system.ts#settleDueProcessing` — is the fourteen-day receivable posted on the night path?
- `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` — find its live callers; is it dead code?
- `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` — are slots enforced on a real booking?
- `src/farmbench/tools/registry/markets.ts#get_processor_queue` — is the queue read live and state-backed?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit herd health or auction mechanics except where a processing sale directly changes them. The lens is whether custom-slaughter acceptance and receivables are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/42-processing-custom-slaughter-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
