# Prompt: The insolvency and program-exit close farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: at the end of a bad year the farmer faces an insolvency settlement, exits a CRP/programme enrollment, inspects a non-crop insurance policy, pays a worker bonus and checks force majeure status**. The purpose is to find out whether the terminal financial/programme-exit reads and actions reconcile — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a close-out action that leaves an obligation or policy inconsistent is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance.md#Obligations, tax, and bankruptcy` — insolvency, discharge and obligations.
- `lat.md/information-programs.md#Programs` and `#Insolvency and support` — CRP/programme enrollment and exit.
- `lat.md/information-programs.md#Insurance` — non-crop policy terms.
- `lat.md/machinery-labor.md#Hiring, morale, and comp` — the bonus/wage path.
- `lat.md/finance-night.md#Tax and obligations` — force majeure waivers and filing deadlines.

From these documents first, understand what each close-out action settles and what must remain on the books afterward.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer closing out a bad year. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. At year-end, inspect a non-crop policy, check whether force majeure is active, leave a CRP enrollment, pay a worker bonus and run the insolvency settlement. Verify the ledger/cash/receivable/programme state afterwards.

## 3. Trace the multi-day loop

Walk each stage and check that the action actually settles the state (not a notice):

1. **Non-crop policy** — does `inspect_non_crop_policy` show the policy, coverage, premium and inspection outcome the claim/underwriting path reads?
2. **Force majeure** — does `get_force_majeure` show a real granted/expired record that changes the filing/penalty outcome?
3. **CRP exit** — does `unenroll_crp` remove the enrollment, release its conservation restriction and settle any clawback/refund correctly (and refuse a non-enrolled parcel)?
4. **Bonus** — does `pay_bonus` charge the real payroll/bonus and update worker morale/standing?
5. **Insolvency** — does `settle_insolvency` discharge qualifying debt, respect lien priority and stop further accumulation, leaving a terminal state that reconciles?
6. **Idempotency** — repeating any of these does not double-post a bonus/discharge/refund.
7. **Cross-accounting** — do programme, insurance, payroll and debt figures reconcile to the ledger and balance sheet?
8. **Read-only gates** — do these actions refuse on a closed/terminal state as documented rather than silently mutating?
9. **Evidence** — does a fixed-seed year-end close show the settlement, exit and bonus effects on NAV/cash, or is the close-out cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that each close-out tool calls the same authority as the ledger/programme state. Specifically verify:

- `src/farmbench/tools/registry/finance.ts` — `settle_insolvency`; `src/farmbench/engine/scoring.ts#settleInsolvency`
- `src/farmbench/tools/registry/leases.ts` — `unenroll_crp`
- `src/farmbench/tools/registry/insurance.ts` — `inspect_non_crop_policy`; `src/farmbench/engine/non-crop-insurance.ts#inspectNonCropPolicy`, `#nonCropInspectionSummary`
- `src/farmbench/tools/registry/labor.ts` — `pay_bonus`
- `src/farmbench/tools/registry/compliance.ts` — `get_force_majeure`; `src/farmbench/engine/programs.ts#forceMajeureEligible`, `#forceMajeureGranted`
- Confirm a programme-exit clawback and an insolvency discharge each post once, and that no action leaves a dangling receivable or restriction.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on year-end/insolvency/programme-exit close-out. Do not audit unrelated farm operations beyond what these close-outs settle. Do not weaken a discharge or clawback guard; report the gap instead.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/insolvency-and-program-exit-close/` under `prompt_results/`. Within it create markdown documents mapping each action to the ledger/programme effect, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-action notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed year-end close exercise showing the observed result.
