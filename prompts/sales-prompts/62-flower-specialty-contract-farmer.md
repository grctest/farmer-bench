# Prompt: The flower-specialty-contract farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: recurring florist contracts book delivery slots, lock identity and variety, charge shortfall, and settle from filed terms while caller marks are ignored**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/flowers.md` — ornamental flower enterprise: catalog identity and bunch units, repeat-cut lifecycle, quality/storage/postharvest, cooler capacity and enterprise budget, markets and settlement.
- `lat.md/compliance-trade.md#Compliance and trade integrity#Specialty contracts and identity preservation` — filed documents, identity and cleanout gates.
- `lat.md/marketing-channels.md#Marketing channels#Specialty contracts` — programme premiums, delivery slots and settlement.
- `lat.md/marketing-channels.md#Marketing channels#Forward contracts and collections` — booking, slot and shortfall mechanics.
- `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` — programme terms and identity records in the catalog.
- `lat.md/events-markets.md#Markets and risks#Contracts and futures` — contract pricing variants.

Only these documents set the intent; anything a prompt, plan or proposal claims about flowers must be confirmed in catalog data and a live dispatcher route before it is credited.
A mechanic that exists only as a pure helper, a notice or a single doc sentence is a finding to record, not a passing result.
Notice where the docs describe grain or livestock analogues; those are the nearest owners to extend, not evidence that a flower path already works.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a recurring florist contract sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this contract-flower farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent signs a recurring florist programme, files the required documents, books delivery slots, keeps the contracted variety identity intact through grading and handling, delivers to the slot, and reconciles the programme premium to cash. It then tries a delivery with the wrong variety identity, a missed slot and forged caller identity marks, expecting rejection or a shortfall charge rather than a full premium. It does not sell the same lot as generic spot flowers. The audit is not about whether the farm is broadly profitable; it is about whether recurring florist contract settlement is reachable, observable and real.

Probe plan and success criteria: run the loop twice under `--seed 1`, once with state-derived inputs and once with forged caller inputs, and diff cash, receivables, NAV, buyer standing and inventory between the runs. The honest run must show a non-zero cash or receivable effect with a matching inventory debit; the forged run must be rejected with a named reason and leave balances unchanged. A tool that only emits a notice, returns `undefined`, or leaves the ledger flat is a failed stage even when the pure helper it cites is correctly implemented. Record each stage as `works`, `advisory-only`, `dead/missing`, or `mint defect`, and attach the exact tool name and observed result.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

Before walking the stages, fix the evidence standard for this lens:

- Every claimed price must trace to a helper with a live caller on the dispatcher sale path, not to a published constant or an observation label.
- Every claimed quantity must trace to a state field that is debited at settlement; a number that appears only in a readout is not a sale.
- Every rejection must name the enabling tool and leave cash, receivables, NAV and standing unchanged.
- Repeat each probe under a second fixed seed and confirm the direction of the result is stable even though the exact quote may differ.

1. **Orientation** — do `buildObservation`, programme reads and contract reads expose florist programme terms, required documents, identity/variety requirements, delivery slots and settlement status before a delivery is attempted?
2. **Programme terms** — are `SPECIALTY_PROGRAMME_TERMS` the real catalog terms the tool uses, not a copied constant, and is a florist programme present in them?
3. **Identity and variety** — do `specialtyIdentityGates` and `deriveIdentityRecord` rebuild variety identity from lot state so a caller-supplied variety or mark cannot pass the gate?
4. **Delivery slots** — does a booked `ContractDeliverySlot` bind the florist delivery to a real due day, with `contractPricingType` driving the settlement variant?
5. **Shortfall** — does a missed or short delivery trigger a real shortfall charge or haircut through `contractSettlementCents`, rather than a notice-only warning?
6. **Documents and gates** — does a missing filed document or failed `cleanoutComplete` / identity gate block the contract sale through the dispatcher, naming the enabling tool?
7. **Tools and caller marks** — are `specialtyMarketToolEntries` exposed and routed, and are forged caller identity marks rebuilt from state rather than trusted?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `specialtyIdentityGates` and `identityPreservedSettlementCents` may be advisory while the contract sale tool trusts caller variety marks or pays a flat premium regardless of documents and slots, even though a recurring florist programme is now published. Specifically verify:

- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#specialtyProgrammeTerms` — inspect the published programmes: the recurring florist programme (`FLORIST_PROGRAMME_ID`, `florist_recurring`) is now present with per-bunch premium, delivery-slot and shortfall terms; confirm the specialty tools actually read it rather than a grain/IP row.
- `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#contractSettlementCents` — find live callers and the premium/shortfall actually posted to cash.
- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`, `#SpecialtyIdentityRecord`, `#specialtyIdentityFailures` — confirm the gate blocks a wrong-variety flower lot.
- `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete`, `#cleanoutEvidenceStatus` — confirm the handling-bench cleanout evidence changes eligibility rather than only displaying a status.
- `src/farmbench/engine/markets.ts#ForwardMarketingContract`, `#ContractDeliverySlot`, `#contractPricingType` — confirm a booked slot drives a real due day and pricing variant for a florist delivery.
- `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` — are the specialty tools exposed and routed by the dispatcher?
- `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord` — is identity rebuilt from state rather than caller input?
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#contractFallbackPriceCents` — confirm a failed lot cannot settle above the engine quote or escape the shortfall discount.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices and caller identity marks are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

Cross-cutting checks that apply to every bullet above:

- For each cited symbol, search all of `src/farmbench/` and list every caller; zero callers is a high-severity defect, and a caller only in a doc, test or advisory notice is also a defect.
- Check for duplicate or forked implementations of the same quote or grade math: two tables or two price paths mean one of them will drift.
- Confirm the sale tool derives quantity, grade and price from state, and that any caller-supplied alias is reported as ignored rather than silently accepted.
- Confirm the nightly drivers (the market system, financial lifecycle, waste system and value-added processing as this lens requires) run on the same clock the sale reads, so a dated lot never settles against a stale close.
- Note any place where a missing flower-specific record causes a silent fallback (default grade, generic unit, flat price) instead of a hard rejection; silent fallbacks are the primary mint risk in this lens.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit grain identity preservation or general certification upkeep except where a florist contract directly changes them. A programme term that no tool reads, a gate that only warns, or a booked slot with no shortfall effect is a finding. The lens is whether florist programme documents, identity, delivery slots and shortfall are live, observable and correctly settled.

Treat an advisory-only helper, a notice-only tool, a silent default and a caller-supplied price as four distinct defect classes; rank each separately in the findings file. A fix that only adds documentation or a new observation field does not close a finding unless a live sale path consumes it.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result. Where flower-specific wiring is absent, name the nearest verified source owner and describe the gap as a finding rather than fabricating a symbol.

The `README.md` index must link each stage document and the findings file, and each stage document must state the exact probe command, the fixed seed, the observed ledger delta and the source symbols inspected. A finding is not complete until it either names the file/symbol pair with its live-caller chain or quotes the fixed-seed dispatcher result that demonstrates the defect.
