# Ledger-cash reconciliation farmer — readiness audit index

Scope: one narrow systems lens — **does ledger cash always equal `finance.cashCents` after any posting?** The audit adopts an AI agent playing a fixed-seed (`--seed 1`) season through the public tool surface, checking reconciliation after spot postings, receivables, deferred pay and term loans, Night settlement, and the invariant hub. It does not audit broad profitability, taxes, insurance, NAV valuation, household life, or succession. Verdict: the equality holds in observed runs because postings mirror cash from the ledger, but the check that enforces it is **Night-close-only and absent from the dispatcher**, so it is not live after every posting and is not observable to the agent.

## Probe setup

Observed results below come from actually running the repository through its public tool surface and engine helpers with the working Bun at `/workspace/.tools/bun` (project declares ≥1.3.14). All probes use `FARMBENCH_DATA_DIR=/tmp/opencode/probe-integrity-02`. Other processes were concurrently editing `src/`; no transient parse failure occurred, so no mirror was needed. No report value was hand-authored.

| Probe | Command (run from `/workspace/farmer-bench`, `export PATH="/workspace/.tools:$PATH"`) | Observed |
|---|---|---|
| Env health | `FARMBENCH_DATA_DIR=/tmp/opencode/probe-integrity-02 bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, no mechanics |
| Orientation | `bun agent-extra-readiness/integrity/ledger-cash-reconciliation-farmer/probes/probe-orientation.ts` | `get_observation`/`get_finance` ok; no ledger-cash key in observation; `financeCashCents == ledgerCashCents == 10000000` |
| Cash posting | `bun .../probes/probe-posting.ts` | borrow/repay/micro all `reconciled:true`; cash `10000000 → 10100000 → 10060000 → 10310000` |
| Receivable lifecycle | `bun .../probes/probe-receivable.ts` | deferred sign: cash unchanged; delivery posts 46000c to `receivables`; evening collection: cash `10000000 → 10046000`, receivables `→ 0`, `settled` |
| Hub timing | `bun .../probes/probe-hub-timing.ts` | desynced state: `assertStateInvariants` throws, `assertLedgerBalanced` passes, `get_observation` ok, `endPhase(morning)` **accepts still-desynced**, `endPhase(night)` throws |
| Full season | `bun .../probes/probe-full-season.ts` | 1460 ticks, 393 postings, `mismatches: 0`, final cash `8240845 == ledger 8240845` |

Raw outputs are in `evidence/`; probe sources in `probes/`.

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about cash and ledger before any posting.
2. [Spot cash posting](02-spot-cash-posting.md) — cash-moving posts and the immediate equality check.
3. [Receivable posting](03-receivable-posting.md) — deferred payment posts to receivables, settles into cash at day close.
4. [Deferred pay and term loans](04-deferred-pay-and-term-loans.md) — loan postings, ledger `term_loan` vs `finance.termLoans`.
5. [Night reconciliation](05-night-reconciliation.md) — the batched finance settlement and the catch-up invariant at day close.
6. [Balance computation](06-balance-computation.md) — `accountBalanceCents` as the authoritative ledger cash sum.
7. [Hub assertion](07-hub-assertion.md) — `assertStateInvariants`, `assertLedgerBalanced`, and their real call cadence.
8. [Evidence and settlement](08-evidence-and-settlement.md) — the fixed-seed 365-day record and whether the check is advisory.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — the cash-equality invariant runs only at Night close (`endPhase` passes `validate:false` on morning/afternoon/evening), and the dispatcher never checks it; "after any posting" is false (F1).
2. **High** — no tool or observation field exposes the authoritative ledger cash sum; the agent sees only the mirrored `finance.cashCents`, so reconciliation is not independently observable (F3).
3. **High** — `assertLedgerBalanced` checks only debit/credit balance, not cash-vs-finance equality; that check lives solely in the hub wrapper, whose cadence is nightly (F2).

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/finance.md#Ledger`, `lat.md/invariants.md#Invariant hub`, `lat.md/finance-night.md#Night finance internals`, `lat.md/validity.md#Publication gates`, `lat.md/simulation.md#Tick ordering`, `lat.md/simulation.md#Farm state and invariants`, `lat.md/state-model.md#Core and extensions`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/cli-and-operations.md#Verification depth`.

Semantic `lat search` returned no results (no LLM key configured); grounding used direct section reads as `AGENTS.md` prescribes.
