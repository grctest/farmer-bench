# Prompt: The disease-outbreak, standstill and restock farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle: a reportable disease hits the herd or region, a standstill and control zone close movement, the farmer tests and culls or holds, and finally restocks cleanly**. The purpose is to find out whether the outbreak-to-restock path works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md#Disease and health` and `#Movement, processing, and reportables` — notifiable disease, standstill and movement certificates.
- `lat.md/livestock.md#Lifecycle verbs and recovery` — culling, quarantine, depopulation and recovery.
- `lat.md/compliance-trade.md#Food safety` — milk/egg/product holds and residue.
- `lat.md/environmental-systems.md#Waste handling` — carcass/dead-stock disposal windows.
- `lat.md/finance.md#Ledger` — the write-offs and indemnity during an outbreak.

From these documents first, understand how a disease is reported, how movement is blocked, what testing/culling options exist, and how the farm recovers.

## 2. Adopt the persona

Adopt the perspective of an AI agent livestock farmer facing a disease outbreak. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Detect a sick animal, report the disease, observe the standstill and control zone, try to move or sell an animal (and be refused), test, treat or depopulate as appropriate, dispose of mortalities, clean, and then resume normal sales and restocking. Record dates and every temporary block.

## 3. Trace the multi-week operational loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real block/zone/record effect, not a notice-only result):

1. **Detection** — do observations and herd status show the sick individual/herd and the enabling report tool?
2. **Report** — does reporting a notifiable disease create a real control zone/standstill and notice, with the correct disease classification?
3. **Movement block** — are sale, auction, movement certificate and transport calls refused for herds inside the standstill/control zone (and do certificates fail closed)?
4. **Testing and treatment** — do tests, vet scripts and quarantine resolve the episode or show a clear negative/positive path?
5. **Dairy/product holds** — where applicable, does a milk hold/withdrawal block the bulk tank and discard the affected milk?
6. **Culling/depopulation** — does a depopulation plan/cull remove the affected animals, record the disposal duty and value write-off, and respect the vet/indemnity rules?
7. **Cleaning and recovery** — does the farm clear the zone/standstill only at the documented expiry, and does normal sale/trade resume after?
8. **Restock** — can the agent buy replacement animals, and does the standstill/premises rule affect the purchase?
9. **Ledger** — do the costs, write-offs and any indemnity post once to the ledger/NAV?
10. **Evidence** — does a fixed-seed outbreak show the whole timeline and the blocked-then-resumed sales, or is the control zone cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the disease-control helpers are wired to sale/movement gates. Specifically verify:

- `src/farmbench/engine/livestock-reportable.ts#notifiableClassificationFor`, `#insideStandstillRadius`, `#insideControlZone`, `#orderStandstill`, `#standstillStatus`, `#advanceDiseaseControlZonesNight`, `#depopulationPlan`
- `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `#certificateForHerd`, `#movementReport`
- `src/farmbench/engine/livestock-disease.ts` — disease state, testing and recovery path
- `src/farmbench/engine/livestock-reportable.ts#applyDairyHpaiMilkHold`, `#milkHoldStatus`
- `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` — carcass disposal window
- `src/farmbench/tools/registry/livestock` — `report_disease`, movement/vet handlers and sale gate paths
- Confirm a sale/trade of an animal inside an active standstill is refused rather than silently allowed.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the disease outbreak and movement-control lifecycle. Do not audit unrelated livestock management beyond what the outbreak blocks or changes. Do not weaken a standstill/movement guard; report the gap instead. Expected refusals (movement certificate, sale) are successful outcomes; a silent sale during a standstill is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/disease-outbreak-standstill-restock/` under `prompt_results/`. Within it create markdown documents mapping each stage of the outbreak timeline, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed outbreak exercise showing the observed result.
