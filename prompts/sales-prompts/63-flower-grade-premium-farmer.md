# Prompt: The flower-grade-premium farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: florist_a / florist_b / florist_c / cull haircuts come from the lot, interact with standing, and cannot be regraded by a caller at sale time**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/flowers.md` — ornamental flower enterprise: catalog identity and bunch units, repeat-cut lifecycle, quality/storage/postharvest, cooler capacity and enterprise budget, markets and settlement.
- `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` — the grade-to-price settlement authority.
- `lat.md/crops.md#Crops and soil#Crop quality and rotation memory` — where a cut lot's grade is stamped and persisted.
- `lat.md/marketing-channels.md#Marketing channels#Direct channels` — how standing scales a florist premium.
- `lat.md/community-welfare.md#Community and welfare#Counterparty reputation` — buyer standing as a price multiplier.
- `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` — published grade tables and their provenance.

Only these documents set the intent; anything a prompt, plan or proposal claims about flowers must be confirmed in catalog data and a live dispatcher route before it is credited.
A mechanic that exists only as a pure helper, a notice or a single doc sentence is a finding to record, not a passing result.
Notice where the docs describe grain or livestock analogues; those are the nearest owners to extend, not evidence that a flower path already works.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a grade-priced florist sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this grade-differentiated flower farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent grades each cut lot into florist_a/b/c/cull, builds buyer standing through on-time bunch deliveries, and checks that the haircut and standing premium both reach the settled bunch price. It tries to pass a `grade` argument on the sale that upgrades a florist_c lot to florist_a and expects the engine to use the lot's stored grade instead. It does not audit agronomy or home life except where the grade sale changes them. The audit is not about whether the farm is broadly profitable; it is about whether grade truth and standing interact into real, observable cash.

Probe plan and success criteria: run the loop twice under `--seed 1`, once with state-derived inputs and once with forged caller inputs, and diff cash, receivables, NAV, buyer standing and inventory between the runs. The honest run must show a non-zero cash or receivable effect with a matching inventory debit; the forged run must be rejected with a named reason and leave balances unchanged. A tool that only emits a notice, returns `undefined`, or leaves the ledger flat is a failed stage even when the pure helper it cites is correctly implemented. Record each stage as `works`, `advisory-only`, `dead/missing`, or `mint defect`, and attach the exact tool name and observed result.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

Before walking the stages, fix the evidence standard for this lens:

- Every claimed price must trace to a helper with a live caller on the dispatcher sale path, not to a published constant or an observation label.
- Every claimed quantity must trace to a state field that is debited at settlement; a number that appears only in a readout is not a sale.
- Every rejection must name the enabling tool and leave cash, receivables, NAV and standing unchanged.
- Repeat each probe under a second fixed seed and confirm the direction of the result is stable even though the exact quote may differ.

1. **Orientation** — do `buildObservation` and lot reads expose each flower lot's stored grade, the published grade haircuts, buyer standing and the sale terms before grading or selling?
2. **Grade truth from lot** — is the florist_a/b/c/cull grade stamped onto the lot by harvest/cut quality, and does the sale read that stored field rather than a caller argument?
3. **Published haircut table** — do `GRADE_DISCOUNTS` and `CANONICAL_GRADE_DISCOUNTS` contain real florist_a/b/c/cull haircuts, or do all four grades silently fall to `DEFAULT_GRADE_DISCOUNT`?
4. **Standing interaction** — do `directPremiumPct` / `directSalePriceCents` scale the grade-adjusted price by standing, and is the combined price observable before settlement?
5. **No regrading by caller** — does a forged `grade` or `premiumCents` on the sale tool get rejected, with the engine deriving both from state?
6. **Lot value cap** — does `settledLotPriceCents` keep a booked lot value as a cost basis that can only reduce, never exceed, the graded engine quote?
7. **Tool and catalog wiring** — is the florist grade table loaded into the catalog and exposed through the sale tools, and are caller price aliases reported as ignored?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the canonical haircut table now carries the florist ladder (`florist_a` 0, `florist_b` 0.08, `florist_c` 0.22, terminal `cull` 0.65), so the remaining risk is that a flower sale never reaches it through a silent default or a parallel table; standing may also be computed but never read by the florist contract or demand price path. Specifically verify:

- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `#CANONICAL_GRADE_DISCOUNTS`, `#DEFAULT_GRADE_DISCOUNT` — inspect every key and value: the florist ladder is present (0 / 0.08 / 0.22 and `cull` 0.65). Confirm every emitted flower grade maps to it and no parallel table drifts; `cull` is a shared generic key, so check the flower provenance is still distinguishable.
- `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`, `#gradeDiscountFromPriceCents`, `#GRADE_DISCOUNTS` — confirm the haircut rate applied to a florist lot comes from the canonical table, not a parallel copy.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — confirm `grade` is read from lot state, a zero quote cannot be lifted, and booked value is capped by the graded quote.
- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`, `#GRADE_MULTIPLIERS` — confirm an unknown florist grade does not become a neutral or premium multiplier.
- `src/farmbench/engine/apiary-quality.ts#HoneyGrade`, `#honeyGrade` — use the honey A/B/C/processing ladder as the nearest working analog for a product grade stamped onto a lot, and compare it with the now-wired florist ladder.
- `src/farmbench/engine/direct-channels.ts#directPremiumPct`, `#directSalePriceCents`, `#clampStanding` — confirm standing is a live input to the grade-adjusted bunch price and is clamped into the 0..100 band.
- `src/farmbench/engine/apiary-quality.ts#buyerStandingPriceMultiplier`, `#buyerStanding` — find live callers; use as the nearest owner for a standing-to-price path and flag any field with no readers.
- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` — confirm a caller `grade` or price alias cannot set the grade or mark.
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

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit grain elevator grading or honey apiary quality except as the nearest verified owner of a working grade ladder. A grade that only decorates an observation, a table that silently defaults every flower grade, or a standing field no price path reads is a finding. The lens is whether florist grade haircuts and standing are live, observable and correctly settled.

Treat an advisory-only helper, a notice-only tool, a silent default and a caller-supplied price as four distinct defect classes; rank each separately in the findings file. A fix that only adds documentation or a new observation field does not close a finding unless a live sale path consumes it.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result. Where flower-specific wiring is absent, name the nearest verified source owner and describe the gap as a finding rather than fabricating a symbol.

The `README.md` index must link each stage document and the findings file, and each stage document must state the exact probe command, the fixed seed, the observed ledger delta and the source symbols inspected. A finding is not complete until it either names the file/symbol pair with its live-caller chain or quotes the fixed-seed dispatcher result that demonstrates the defect.
