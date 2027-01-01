# Prompt: The co-op capital-call and failure farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-month lifecycle: a farmer's cooperative issues a capital call and then fails, leaving the farmer to decide whether to pay, borrow against equity, or leave — and to reconcile patronage, equity and the loss**. The purpose is to find out whether the co-op membership/capital-call failure path works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/community-welfare.md#Cooperatives` — membership, equity, capital calls, patronage and failure.
- `lat.md/enterprise-economics.md#Chains and sale paths` — co-op marketing channels and settlement.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — how a capital call or failure debit reconciles.
- `lat.md/finance-night.md#Tax and obligations` — the night/obligation posting for a call.
- `lat.md/land-water.md#Reconsidered land enterprises` — the membership decision context.

From these documents first, understand what a capital call is, how equity and patronage are accounted, and what happens if the cooperative fails or the farmer refuses to pay.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer who is a co-op member. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Join a co-op, earn patronage, receive a capital call, decide to pay or borrow to cover it (and test a missed call), then experience a co-op failure and decide whether to stay, leave or take the loss. Record the equity and cash consequences.

## 3. Trace the multi-month loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real equity/cash/patronage effect, not a notice-only result):

1. **Orientation** — does `get_coop_status` / observations show membership, equity, patronage, pending calls and the next enabling tool?
2. **Join and patronage** — does `join_coop` and the marketing channel produce patronage/equity, and is patronage paid as documented?
3. **Capital call** — does a capital call create a real obligation with a due date and amount that matches equity/coop terms?
4. **Paying** — does `pay_coop_call` reduce the obligation and equity correctly, once and only once?
5. **Missed call / default** — does refusing or missing a call create a real payable/default consequence with an enforceable remedy?
6. **Borrowing to pay** — can the farmer use operating credit to cover a call, and does it deepen debt/covenants honestly?
7. **Failure** — does `record_coop_failure`/the failure path write down equity, post the loss against the right accounts and notify the member?
8. **Leave/exit** — does `leave_coop` settle or forfeit equity and stop future calls/patronage?
9. **Accounting integrity** — do equity, cash, debt and NAV reconcile with no double-counted patronage or capital call?
10. **Evidence** — does a fixed-seed co-op exercise show the call/failure/exit outcomes, or is the co-op path cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the co-op equity/call/failure helpers are wired. Specifically verify:

- `src/farmbench/engine/coop-system.ts#coopPatronageCents`, `#coopCapitalCallTerms`, `#scheduleEngineCoopCapitalCall`, `#scheduleEngineCoopFailure`, `#settleDueCoopCapitalCalls`, `#applyCoopCallDefault`, `#writeDownCoopFailure`, `#coopDefaultExposure`, `#coopMembershipActive`
- `src/farmbench/engine/coop-status.ts#coopStatusView`
- `src/farmbench/tools/registry/finance.ts` — `join_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `pay_coop_call`, `record_coop_failure`, `leave_coop`
- Confirm a paid call is idempotent, an unpaid call has a real default remedy, and a co-op failure does not leave equity double-counted.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on co-op membership, capital calls, patronage and failure. Do not audit unrelated marketing channels beyond what the co-op path uses. Do not weaken a call/default/equity guard; report the gap instead. Expected default/forfeiture outcomes are successful outcomes; a silent bailout is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/coop-capital-call-and-failure/` under `prompt_results/`. Within it create markdown documents mapping each stage of the co-op lifecycle, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed co-op exercise showing the observed result.
