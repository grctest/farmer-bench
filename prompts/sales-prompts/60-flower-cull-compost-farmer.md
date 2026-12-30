# Prompt: The flower-cull-compost farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: unmarketable flowers are a grade-routing and disposal boundary, not a cash mint — cull stems must route to compost or waste duties and never settle through a sale tool**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/flowers.md` — ornamental flower enterprise: catalog identity and bunch units, repeat-cut lifecycle, quality/storage/postharvest, cooler capacity and enterprise budget, markets and settlement.
- `lat.md/crops.md#Crops and soil#Yield and harvest` — where a cut lot is graded and where cull material is separated.
- `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` — unsound-lot blocks and what may be donated, composted or discarded.
- `lat.md/community-welfare.md#Community and welfare#Community standing#Food-bank donation outlet` — the donation outlet that must not accept unsound cull flowers.
- `lat.md/environmental-systems.md` — composting, waste duties and disposal standing effects.
- `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` — what a zero or absent market quote settles at.

Only these documents set the intent; anything a prompt, plan or proposal claims about flowers must be confirmed in catalog data and a live dispatcher route before it is credited.
A mechanic that exists only as a pure helper, a notice or a single doc sentence is a finding to record, not a passing result.
Notice where the docs describe grain or livestock analogues; those are the nearest owners to extend, not evidence that a flower path already works.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a cull-flower-to-compost boundary is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this cut-flower farm and turning a profit without minting cash from trash. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent cuts stems, grades each lot, routes sound bunches to market and cull stems to a compost windrow or waste duty, and checks that no sale tool will pay for the cull portion. It tries to sell a cull lot with a forged price, tries to donate an unsound lot to the food bank, and expects both to be blocked without cash or standing credit. It does not audit livestock nutrition or machinery except where disposal directly changes them. The audit is not about whether the farm is broadly profitable; it is about whether the cull-versus-compost boundary is live, observable and cash-honest.

Probe plan and success criteria: run the loop twice under `--seed 1`, once with state-derived inputs and once with forged caller inputs, and diff cash, receivables, NAV, buyer standing and inventory between the runs. The honest run must show a non-zero cash or receivable effect with a matching inventory debit; the forged run must be rejected with a named reason and leave balances unchanged. A tool that only emits a notice, returns `undefined`, or leaves the ledger flat is a failed stage even when the pure helper it cites is correctly implemented. Record each stage as `works`, `advisory-only`, `dead/missing`, or `mint defect`, and attach the exact tool name and observed result.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

Before walking the stages, fix the evidence standard for this lens:

- Every claimed price must trace to a helper with a live caller on the dispatcher sale path, not to a published constant or an observation label.
- Every claimed quantity must trace to a state field that is debited at settlement; a number that appears only in a readout is not a sale.
- Every rejection must name the enabling tool and leave cash, receivables, NAV and standing unchanged.
- Repeat each probe under a second fixed seed and confirm the direction of the result is stable even though the exact quote may differ.

1. **Orientation** — do `buildObservation` and lot reads expose cut-flower lots, their grades, cull counts, compost windrows, waste duties and the food-safety blocks before any routing decision?
2. **Grade routing** — is a cull grade stamped onto the lot by the harvest/cut path, so a lot cannot be re-labelled as a sound bunch by a caller at sale time?
3. **No cash for cull** — does `settledLotPriceCents` return zero for an unquoted or unsellable cull grade, and does the dispatcher refuse the sale rather than posting phantom cash?
4. **Compost boundary** — can flower cull actually be used as feedstock for `buildCompostPile`, and is finished compost mass bounded by `COMPOST_FINISHED_SHARE` rather than created from nothing?
5. **Waste duty gate** — does the waste system levy a real cost or standing hit when cull flowers are left unmanaged, and is `WasteDutyKind` extended for a flower-cull duty or is the route only an advisory notice?
6. **Donation boundary** — does `lotConsumptionBlock` and `UNSOUND_LOT_GRADES` stop an unsound cull lot from being laundered through the food-bank donation outlet for standing credit?
7. **Catalog and tool wiring** — is there a flower-cull product and a compost feedstock record in the catalog, and are the disposal tools exposed and routed — or is the cull branch dead data with the nearest owner being the existing manure/compost path?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** compost and waste helpers are wired only to herd/manure feedstock and generic duty kinds, while a stamped cull flower lot is refused as unsound before the cull channel can price it — so cull flowers may either vanish with no economic trace or silently mint cash. Specifically verify:

- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `#DEFAULT_GRADE_DISCOUNT` — inspect every key: it now includes the florist ladder (`florist_a`, `florist_b`, `florist_c`, `cull`), so verify a stamped cull lot takes the `cull` haircut and an unknown flower grade falls to the 5% default. Record any missing flower-specific grade as a finding and name the table as the nearest owner.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — confirm an unsellable/zero market quote returns a zero payable price and cannot be lifted by a booked lot value or caller mark.
- `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`, `#gradeMultiplier` — confirm a cull grade cannot be converted into a premium by a helper that defaults unknown grades to a neutral multiplier.
- `src/farmbench/engine/manure-storage.ts#buildCompostPile`, `#COMPOST_FINISHED_SHARE`, `#COMPOST_TURNS_REQUIRED`, `#COMPOST_CURE_DAYS` — find the accepted feedstock source; today it is stored herd/manure output, so a flower-cull feedstock path is missing wiring, not a live sale-adjacent route.
- `src/farmbench/engine/waste-system.ts#WASTE_DUTY_KINDS`, `#WasteDutyKind`, `#chargeWasteDuty`, `#wasteStandingHit`, `#expiredProductApplied` — confirm whether an unmanaged flower-cull duty debits cash or only produces a notice, and name the missing flower-cull duty as a finding.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`, `#traceabilityComplete` — confirm an unsound cull lot is blocked at the donation and sale outlets.
- `src/farmbench/engine/community.ts#deriveDonationTransferId`, `#resolveDonationLot`, `#foodBankIntakeOf` — confirm no standing is granted for an unsound flower donation.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

Cross-cutting checks that apply to every bullet above:

- For each cited symbol, search all of `src/farmbench/` and list every caller; zero callers is a high-severity defect, and a caller only in a doc, test or advisory notice is also a defect.
- Check for duplicate or forked implementations of the same quote or grade math: two tables or two price paths mean one of them will drift.
- Confirm the sale tool derives quantity, grade and price from state, and that any caller-supplied alias is reported as ignored rather than silently accepted.
- Confirm the nightly drivers (the market system, financial lifecycle, waste system and value-added processing as this lens requires) run on the same clock the sale reads, so a dated lot never settles against a stale close.
- Note any place where a missing flower-specific record causes a silent fallback (default grade, generic unit, flat price) instead of a hard rejection; silent fallbacks are the primary mint risk in this lens.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit herd manure physics, general food-safety regulation or nutrition except where a cull-flower disposal directly changes them. A compost windrow that only grows a number without a real feedstock debit, a cull sale that posts cash, or a notice-only waste duty is a finding. The lens is whether the cull-versus-compost boundary is live, observable and correctly settled.

Treat an advisory-only helper, a notice-only tool, a silent default and a caller-supplied price as four distinct defect classes; rank each separately in the findings file. A fix that only adds documentation or a new observation field does not close a finding unless a live sale path consumes it.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result. Where flower-specific wiring is absent, name the nearest verified source owner and describe the missing cull grade, product or compost feedstock as a finding rather than fabricating a symbol.

The `README.md` index must link each stage document and the findings file, and each stage document must state the exact probe command, the fixed seed, the observed ledger delta and the source symbols inspected. A finding is not complete until it either names the file/symbol pair with its live-caller chain or quotes the fixed-seed dispatcher result that demonstrates the defect.
