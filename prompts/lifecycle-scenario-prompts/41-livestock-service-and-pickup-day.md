# Prompt: The livestock-service and livestock-pickup day

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: a farmer manages a livestock service-day — milk testing, calf quotes, rescheduling a processor pickup, spreading pen manure and scheduling a fish harvest — using the corresponding livestock and logistics tools**. The purpose is to find out whether these livestock service actions work end-to-end — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a quote or pickup action that nothing consumes is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md#Dairy and processing` and `#Herds` — dairy tests, pickups and herd state.
- `lat.md/livestock-systems.md#Weaning and young-stock sale` — calf sales and quotes.
- `lat.md/environmental-systems.md#Manure application` — spreading pen manure and storage.
- `lat.md/marketing-channels.md#Fish price catalog authority` and `lat.md/livestock.md` — fish harvest orders.
- `lat.md/finance.md#Ledger` — how a pickup receivable and any fee settles.

From these documents first, understand what each service action reads/writes and what a livestock pickup actually does.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer handling a livestock service day. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a milk test on the dairy herd, get a calf quote before selling, reschedule and then cancel a processor pickup, spread pen manure to a field, and create a fish-harvest work order. Record the state, cash and schedule changes from each.

## 3. Trace the multi-day loop

Walk each stage and check that the action is real and consistent (not a stub):

1. **Milk test** — does `milk_test` return per-cow/tank fat, protein, SCC and residue, excluding treated/withdrawal cows, and does it refuse non-dairy?
2. **Calf quote** — does `get_calf_quote` give the current, unit-aware price the calf sale would settle at?
3. **Processor pickup** — does `manage_pickup` reschedule within the documented window, keeping the receivable; does cancel reverse the receivable and restore inventory; does a removed head refuse (`PICKUP_HEAD_REMOVED`)?
4. **Pen manure** — does `spread_pen_manure` book and apply a real manure order from the pen pool (refuse an empty pool)?
5. **Fish harvest** — does `create_fish_harvest_work_order` create a real work order bound to a stocked pond, and is it reachable through the scheduler?
6. **Schedule conflicts** — do the new orders appear in the work list/budget and block on capacity/cash as documented?
7. **Ledger** — do the fees, manure value, pickup receivable and harvest costs post once to the correct accounts?
8. **Evidence** — does a fixed-seed service-day exercise reconcile the state and the ledger, or are the tools cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that the read tools and action handlers use one authority. Specifically verify:

- `src/farmbench/tools/registry/observability.ts` — `milk_test`
- `src/farmbench/tools/registry/quotes.ts` — `get_calf_quote`
- `src/farmbench/tools/registry/markets.ts` and `src/farmbench/tools/livestock/registry-livestock-pickup.ts` — `manage_pickup`
- `src/farmbench/tools/registry/manure.ts` — `spread_pen_manure`
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — `create_fish_harvest_work_order`
- `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder`
- `src/farmbench/engine/manure-application.ts#calculateManureNutrients`, `#manureWinterSpreadAssessment`
- `src/farmbench/engine/dairy-operations.ts#milkGrade`, `#milkAndBlock` — the milk test's authority
- Confirm a pickup reschedule/cancel actually changes the persisted receivable/inventory and that a fish harvest order is not a dead record.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on these livestock-service actions and their ledger/schedule effect. Do not audit unrelated livestock production beyond what the actions touch. Do not weaken a pickup or withdrawal gate; report the gap instead.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/livestock-service-and-pickup-day/` under `prompt_results/`. Within it create markdown documents mapping each action to the observed state/ledger effect, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-action notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed service-day exercise showing the observed result.
