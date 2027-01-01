# Prompt: The regulator-inspection and variance farmer

You are auditing FarmBench for agentic readiness under **one narrow lifecycle situation: a regulator or inspector is due, a farmer needs a DNR variance, a vet script, a union-rep answer or a force-majeure filing, and the paperwork has to be done correctly before the deadline**. The purpose is to find out whether this compliance-day loop works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md#Compliance filings` and `#Employment compliance and PPE` — inspections, records, employment rules.
- `lat.md/environmental-systems.md#Manure application` — the winter-spread ban and the state-issued DNR variance.
- `lat.md/information-programs.md#Professional consultations` — the union rep, vet and other paid advisers.
- `lat.md/livestock-systems.md#Disease and health` — vet scripts and restricted products.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` and `lat.md/finance-night.md#Tax and obligations` — force majeure waivers and deadline consequences.
- `lat.md/land-water.md#Farm utilities` — inspections and utility compliance where relevant.

From these documents first, understand which authority issues each document, what the deadline is and what a missing document blocks.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer facing an inspection or variance deadline. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Book and complete a safety inspection, consult the union rep, request a DNR variance for winter application, obtain a vet script for a restricted product, and file force majeure or an EQIP preapproval. Record what is allowed, what is refused, and what happens when you skip a step.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state/ledger/eligibility effect, not a notice-only result):

1. **Orientation** — do observations and status tools expose the inspection schedule, outstanding documents and the enabling tool for each deadline?
2. **Safety inspection** — does `schedule_safety_inspection` / `complete_safety_inspection` move the due/stale state, pay the right cost and clear or trigger the notice?
3. **Union rep** — does `consult_union_rep` book the paid labour consultation, and does the resolved reply actually feed `unionRepLabourAdvice` / the wage-setting block (`unionRepLabourBlock`)?
4. **DNR variance** — does `issue_dnr_variance` create a state-issued `emergency_dnr_variance` for the crop year, and does `manureVarianceActive` accept only that stamp (never a caller boolean)?
5. **Vet script** — does `issue_vet_script` allow a restricted product, and does `assessTreatmentPrecision` refuse a restricted treatment without a live script (`VET_SCRIPT_REQUIRED`)?
6. **Force majeure** — does `file_force_majeure` require real evidence, and does a granted waiver actually waive the relevant filing/penalty rather than just returning text?
7. **EQIP preapproval** — does `apply_eqip_preapproval` happen before the practice, and does a practice started before approval get refused?
8. **Records** — does each granted/refused action write the document/record an audit would read?
9. **Deadline coupling** — does each document expire or become stale at the documented time, with a real consequence?
10. **Evidence** — does a fixed-seed compliance day show the documents granted/refused and the eligibility effects, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether each compliance helper is live and whether its state is actually consumed. Specifically verify:

- `src/farmbench/tools/registry/labor.ts` — `schedule_safety_inspection`, `complete_safety_inspection`; `src/farmbench/engine/safety-system.ts#safetyIncidentRate`, `#ergonomicInjuryRate`
- `src/farmbench/tools/registry/consultation.ts` — `consult_union_rep`; `src/farmbench/engine/consultation.ts#unionRepLabourAdvice`, `#unionRepLabourBlock`
- `src/farmbench/tools/registry/manure.ts` — `issue_dnr_variance`; `src/farmbench/engine/manure-application.ts#manureVarianceActive`
- `src/farmbench/tools/registry/animal-care.ts` — `issue_vet_script`; `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision`
- `src/farmbench/tools/registry/compliance.ts` — `file_force_majeure`; `src/farmbench/engine/insurance-engine.ts#insuranceForceMajeurePolicy`
- `src/farmbench/tools/registry/programs.ts` — `apply_eqip_preapproval`
- Confirm each refusal code is registered, each grant is listed in observations, and no caller-supplied flag can substitute for an inspector-issued document.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the inspection/variance/document day and the gates they unlock. Do not audit farm production mechanics beyond what these documents gate. Do not weaken a gate or add an unearned waiver; report the gap instead. Expected rejections (no evidence, expired script) are successful outcomes; a silent bypass is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/regulator-inspection-and-variance/` under `prompt_results/`. Within it create markdown documents mapping each stage of the compliance-day loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed compliance-day exercise showing the observed result.
