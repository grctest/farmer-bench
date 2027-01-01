# Prompt: The euthanasia, rehome and contaminated-disposal farmer

You are auditing FarmBench for agentic readiness under **one narrow lifecycle situation: a herd or flock cannot be kept, animals must be humanely put down or rehomed, and contaminated or refused product must be destroyed with the right records**. The purpose is to find out whether this end-of-life/disposal path works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md#Lifecycle verbs and recovery` and `#Herds` — culling, euthanasia, rehoming and value write-offs.
- `lat.md/livestock-systems.md#Disease and health` and `#Preventive herd health` — vet scripts, withdrawal and disease responses.
- `lat.md/compliance-trade.md#Food safety` — contaminated eggs, residue-failed lots and finished goods.
- `lat.md/environmental-systems.md#Waste handling` — dead-stock deadlines and disposal duties.
- `lat.md/marketing-channels.md` — which disposal/refusal gates block a sale.

From these documents first, understand the difference between a cull sale, welfare euthanasia and rehoming, and which products are unsellable and must be disposed of.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer facing an animal-welfare and food-safety disposal decision. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Put down an animal under a vet script, rehome another group, dispose of contaminated eggs or a refused/residue-failed lot, and verify that each action records its disposal duty and cannot be laundered into a sale.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real removal, ledger, record and gate effect, not a notice-only result):

1. **Orientation** — does `get_herd_status` / observations expose the ailing herd, withdrawal status, vet-script state and next enabling tool?
2. **Vet script prerequisite** — does `euthanize_livestock` require a live vet script for the herd and procedure, and refuse a free kill without one?
3. **Euthanasia** — does `euthanize_livestock` charge the vet fee and disposal cost, remove the animals, record the reason and write the disposal duty?
4. **Rehome** — does `rehome_livestock` move the named animals out of the herd without paying a sale price and record the move?
5. **Contaminated eggs** — does `dispose_contaminated_eggs` clear the collection-time stamp and charge the disposal?
6. **Fish/refused lots** — do `dispose_unsound_fish_lot`, `dispose_refused_lot`, `dispose_expired_finished_good` and `dispose_residue_failed_lot` retire the lot with the right ledger/loss posting?
7. **Dead-stock window** — does `deadStockDeadlineHours` accrue the correct duty if disposal is late?
8. **Sale gates** — confirm none of these disposed/contaminated lots can be sold through any outlet afterwards.
9. **Records** — does each disposal write the record an audit or claim would read (date, reason, method, units)?
10. **Evidence** — does a fixed-seed disposal exercise show the animals/products gone, costs posted once and no sale route remaining, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the disposal helpers are live and cannot be bypassed. Specifically verify:

- `src/farmbench/tools/registry/animal-care.ts` — `euthanize_livestock`, `rehome_livestock`; `src/farmbench/engine/livestock-value.ts#livestockWriteOffEntries`, `#removeHeadAndValue`
- `src/farmbench/engine/food-safety.ts#disposeContaminatedEggs`
- `src/farmbench/engine/animal-enterprises.ts#disposeUnsoundFishLot`
- `src/farmbench/engine/food-safety.ts` — residue-failed/refused lot disposal paths
- `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`, `#chargeWasteDuty`
- `src/farmbench/tools/registry/species-husbandry.ts` — contaminated egg disposal handler
- Confirm a disposed lot is removed from inventory/consumption blocks so no sale outlet can recompose it, and that each cost posts once behind its key.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the end-of-life and disposal path, its costs, records and sale gates. Do not audit unrelated herd mechanics beyond what disposal touches. Do not weaken a vet-script or disposal guard; report the gap instead. Expected rejections (no script, already disposed) are successful outcomes; a silent sell-through is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/euthanasia-rehome-and-disposal/` under `prompt_results/`. Within it create markdown documents mapping each stage of the disposal loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed disposal exercise showing the observed result.
