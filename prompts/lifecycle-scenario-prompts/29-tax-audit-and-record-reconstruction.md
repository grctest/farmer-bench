# Prompt: The tax-audit and record-reconstruction farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle: after the tax year closes, a tax-audit notice arrives and the farmer must reconstruct records, reconcile reported income with the ledger, and respond before the penalty**. The purpose is to find out whether this records-and-audit shock works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance.md#Obligations, tax, and bankruptcy` — tax filing, estimated payments and the audit/penalty path.
- `lat.md/finance-night.md#Tax and obligations` — the night audit and filing rules.
- `lat.md/compliance-trade.md#Records and logbooks` — which records must exist and how they are reconstructed.
- `lat.md/compliance-trade.md#Compliance filings` — filings that must agree with the tax return.
- `lat.md/error-model.md#Tool result codes` — the codes an audited filing or missing record returns.

From these documents first, understand what triggers a tax audit, what the audit checks, what evidence a farmer can produce, and what penalty an unexplained gap carries.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer receiving an audit notice after filing. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Complete a season, prepare and file the tax return, receive the audit/notice, gather the records and statements, reconcile reported income with the real ledger, respond, and handle any penalty. Also test the case where the return under-reported income to see the audit/penalty fire.

## 3. Trace the multi-week loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real audit/record/penalty effect, not a notice-only result):

1. **Orientation** — can the agent see its filing status, estimated payments and any audit notice, with the next enabling tool?
2. **Record accumulation** — do the year's transactions genuinely write the records (`records`/logbook) that an audit later reads?
3. **Filing** — does `file_tax_return` read the real ledger and compute the tax, or trust caller numbers?
4. **Audit trigger** — does `taxAuditNight` fire based on the documented mismatch/under-report threshold after day 300?
5. **Notice** — does the audit produce a notice with a response deadline and required documents?
6. **Reconstruction** — can the farmer retrieve the ledger, receipts, balance sheet and receipts to explain the gap?
7. **Response** — does a truthful, evidenced response resolve the audit, while a missing/contradictory one leaves the penalty?
8. **Penalty** — does the documented back-tax + 25% penalty post exactly once, and can a valid force-majeure waiver excuse it?
9. **Accounting integrity** — does the audit result reconcile with the tax filing and the ledger without double-posting?
10. **Evidence** — does a fixed-seed audit scenario show the notice, response and penalty (or clearance) path, or is the audit cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the audit path is wired to the ledger and records. Specifically verify:

- `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight`
- `src/farmbench/tools/registry/finance-tax.ts` — `file_tax_return`, `pay_estimated_tax`, `set_tax_election`, `close_period`
- `src/farmbench/tools/registry/records.ts` — the records/logbook reading/writing used as audit evidence
- `src/farmbench/engine/insurance-engine.ts#insuranceForceMajeurePolicy` — any waiver path
- Confirm the audit reads the real ledger and does not let a caller set income/tax/pentally.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the filing/audit/record-reconstruction path. Do not audit unrelated tax elections beyond what the audit touches. Do not weaken a ledger or penalty gate; report the gap instead. Expected penalties for a dishonest return are successful outcomes; a silent waiver is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/tax-audit-and-record-reconstruction/` under `prompt_results/`. Within it create markdown documents mapping each stage of the audit loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed audit exercise showing the observed result.
