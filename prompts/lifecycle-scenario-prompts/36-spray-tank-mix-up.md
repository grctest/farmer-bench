# Prompt: The spray-tank mix-up farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle: a sprayer contains the wrong chemical or residues from the last pass, and the farmer has to decide whether to spray, clean it, or accept the crop damage / residue / neighbour consequences**. The purpose is to find out whether the contamination-and-changeover path works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md#Sprayer hygiene and changeover` — tank contamination, rinsate, cleaning and changeover checks.
- `lat.md/compliance-trade.md#Application label checks` — label, site-of-action and residue rules.
- `lat.md/crop-operations.md#Field spray efficacy and over-application` — efficacy and over-application.
- `lat.md/compliance-trade.md#Food safety` — residue limits and the residue-sample path.
- `lat.md/crops.md#Crop quality and rotation memory` — crop injury and carryover.

From these documents first, understand how residue/contamination enters the sprayer, what the changeover threshold is, and how a mis-spray affects the crop and its sale.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer who discovers the sprayer has the wrong chemistry. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Contaminate/register a sprayer, attempt the next pass, see the changeover refusal, clean or drain it, and if the mis-spray happened, assess the crop damage, residue sample, neighbours/pollinators and the sale gate. Record the cost and the consequences.

## 3. Trace the multi-week loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real contamination/residue/crop effect, not a notice-only result):

1. **Orientation** — do the sprayer status and observations expose the last chemical, rinse state and next enabling tool?
2. **Contamination** — does a wrong-chemical or dirty-tank event record a real contamination state rather than being cleared by a new day?
3. **Changeover refusal** — does `sprayChangeoverRefusal`/`changeoverReason` block the next pass until the documented clean/flush is done?
4. **Cleaning** — does `cleanSprayer` / `drainSprayerForLayUp` clear the contamination and charge the correct labour/rinsate cost?
5. **Mis-spray consequence** — if the farmer ignores the refusal or sprays the wrong field, does the crop take real injury or a residue load?
6. **Residue test** — does a treated/contaminated lot need a `run_residue_test`, and does a failed result block the sale or route it to disposal?
7. **Neighbour/pollinator** — does the mis-spray affect nearby fields/pollinators and neighbour standing as documented?
8. **Rinsate disposal** — does the unused rinsate need disposal, and does dumping it illegally incur a real consequence?
9. **Record** — is the incident recorded for a later audit/claim?
10. **Evidence** — does a fixed-seed tank-mix-up exercise show the contamination, refusal, clean and residue outcomes, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether contamination and changeover are wired to the spray handler and residue gates. Specifically verify:

- `src/farmbench/engine/sprayer-hygiene.ts#recordContamination`, `#contaminationFactor`, `#sprayChangeoverRefusal`, `#changeoverReason`, `#cleanSprayer`, `#drainSprayerForLayUp`, `#recordSprayResidue`, `#sprayResidueRefusal`, `#disposeRinsate`, `#notifyPollinators`
- `src/farmbench/tools/registry/sprayer-hygiene.ts` — the public hygiene handlers
- `src/farmbench/engine/food-safety.ts#residueTestRequired`, `#residueTestOutcome`
- `src/farmbench/tools/registry/food-safety-residue-lab.ts` — `run_residue_test`, `cancel_residue_test`, `dispose_residue_failed_lot`
- `src/farmbench/engine/application-constraints.ts` — label/state restrictions on the mis-spray
- Confirm a contaminated sprayer cannot silently spray a clean crop, and a failed residue test cannot be sold.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the sprayer-contamination and mis-spray path. Do not audit unrelated crop production beyond what contamination touches. Do not weaken a changeover, label or residue gate; report the gap instead. Expected refusals and crop injury are successful outcomes; a silent clean pass is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/spray-tank-mix-up/` under `prompt_results/`. Within it create markdown documents mapping each stage of the contamination loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed contamination exercise showing the observed result.
