# Prompt: The output-feeds-enterprise farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: one enterprise's output is minted once, consumed once and settled**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md#Value-added processing` — how a harvest lot is transformed into a processed product and consumed.
- `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` — how specialty lots are processed and moved to saleable inventory.
- `lat.md/enterprise-economics.md#Diversified enterprises` — how digester and energy-feedstock enterprises consume field output.
- `lat.md/crop-operations.md#Hauling and storage` — how inventory quantities are consumed and settled downstream.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what mint-once/consume-once/settled output is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent routes a harvest lot through value-added processing, specialty post-harvest and diversified enterprises (digestate, field-to-energy), then tries to sell both the processed output and the source lot. It reconciles inventory and cash to prove the source was consumed exactly once and the output settled once, with no mint and no unsellable zero-quantity residue. The audit is not about whether the farm is broadly profitable; it is about whether cross-enterprise output flow is live, observable and correctly settled.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface source lots, processed outputs and inventory quantities before any transformation?
2. **Value-added processing** — trace `processValueAddedBatch`; does one input lot become one output and get consumed exactly once?
3. **Specialty post-harvest** — trace `processHarvestLot`; does specialty processing mint one sellable lot without duplicating the source?
4. **Diversified sinks** — trace `applyDigestate` and `convertFieldToEnergy`; do these actually consume field/output quantities and post their effects once?
5. **Inventory consumption** — trace `consumeInventoryQuantity`; is the downstream quantity decremented exactly once against a real balance?
6. **No-double-mint** — confirm the processed output cannot be sold again as the original lot and the source cannot be reprocessed.
7. **Zero-quantity residue** — check that processing does not leave an unsellable zero-quantity lot that inflates inventory or blocks sales.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that output is minted once, consumed once and settled, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the mint-once paths are keyed and the source lot is fully removed on consumption, so the remaining seam is the sale gate and provenance: a blocked graded output may still settle at an outlet that checks only `finishedGoodSaleGate`, and a graded lot loses the source herd id once the source lot is gone, so its withdrawal check falls back to every herd. Specifically verify:

- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` — find its live callers; does it consume the source lot exactly once and produce one settled output?
- `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` — does it consume output quantities and post effects once on the live path?
- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` — does field-to-energy consume the input exactly once without leaving a phantom lot?
- `src/farmbench/engine/postharvest.ts#processHarvestLot` — does it mint one sellable lot and properly clear the source?
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` — does it decrement a real balance once and reject over-consumption?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see source lots, outputs and enabling processing tools before it transforms inventory?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees (for example livestock breeding or marketing channels) except where cross-enterprise output flow directly changes them. The lens is whether mint-once/consume-once/settled output is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/interaction/output-feeds-enterprise-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
