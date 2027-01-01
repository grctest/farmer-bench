# Prompt: The equipment-replacement-cycle farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-year lifecycle: a farmer decides whether to keep repairing an ageing machine, replace it with a new or used one, or sell it — and has to plan the timing, financing and rollout of the new capacity across a season**. The purpose is to find out whether the multi-year machinery replacement cycle works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md#Machinery wear` — wear, condition, repair and failure.
- `lat.md/machinery-labor.md#Acquisition and auctions` — buying, selling, auctions and depreciation.
- `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` — the repair-vs-replace cost decision.
- `lat.md/finance.md#Credit and debt` — financing the replacement.
- `lat.md/scoring.md#NAV and outcomes` — how the old/new machine values sit in the balance sheet.

From these documents first, understand how a machine's resale, repair cost and age interact, and what a rational replacement decision looks like.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer planning machinery replacement over 2–4 years. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Start with an ageing machine, run it through wear and repairs across the years, compare repair vs trade/sell/buy, arrange the financing, and complete the replacement without losing a critical season. Record condition, repair spend, resale quotes and capacity across the cycle.

## 3. Trace the multi-year loop

Walk each stage and check that the decisions actually change outcome (not notice-only):

1. **Orientation** — do `get_machinery_status` / observations show each machine's age, hours, condition, resale estimate and repair history?
2. **Wear and risk** — does the machine's condition actually decline with hours/use, and does a low condition raise breakdown risk or loss?
3. **Repair cost** — does `repair_machine` price parts/shop/labour from real condition, and does a repair restore the documented condition?
4. **Trade/sale value** — does `sell_machine` price the used machine using age/hours/condition and the market, with a real cash/NAV change?
5. **Buy/lease** — do `buy_machine` / `lease_machine` quote the new/used option and its financing, including terms and capacity?
6. **Season timing** — can the farmer schedule replacement so the critical planting/harvest window is not missed?
7. **Financing** — does a loan/lease for the replacement appear as debt and change covenants/cash correctly?
8. **Decision comparison** — does the bench support comparing "repair, keep going" versus "replace now" with real cost/capacity/NAV outcomes?
9. **Disposal** — when a machine is retired/sold, is it removed from the fleet and its book value cleared without a double write-off?
10. **Evidence** — does a fixed-seed multi-year exercise show the ageing/repair/replace outcomes, or is the cycle cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether wear, resale, buy and sell are wired together. Specifically verify:

- `src/farmbench/engine/machinery.ts#withRecomputedResale`, `#realisticResaleValueCents`
- `src/farmbench/tools/registry/machinery.ts` — `buy_machine`, `sell_machine`, `repair_machine`, `lease_machine`, `get_machinery_status`
- `src/farmbench/engine/machinery-system.ts` / `machinery.ts` — wear, condition and breakdown risk
- `src/farmbench/engine/credit.ts` — financing terms for the purchase
- Confirm the resale quote uses the persisted age/hours/condition, not a caller value, and that replacing a machine removes the old one cleanly.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the machinery replacement lifecycle. Do not audit unrelated machinery use beyond what the replacement decision needs. Do not weaken a condition or resale gate; report the gap instead. Expected old-machine breakdown/depreciation is a successful outcome; a free replacement is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/equipment-replacement-cycle/` under `prompt_results/`. Within it create markdown documents mapping each year/stage of the replacement cycle, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-year notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed multi-year machinery exercise showing the observed result.
