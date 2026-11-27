# Closed-period ledger integrity farmer — readiness audit index

Scope: one narrow systems lens — **does every posting keep double-entry balance, and can a closed period be mutated later?** The audit runs a fixed `--seed 1` season through the public tool surface, traces `postLedgerEntry` / `assertLedgerBalanced` / `trialBalanceCents` / `closePeriod` to their live callers, injects an unbalanced posting and a post-close mutation, and checks what the agent can observe. It does not audit broad profitability, crop or livestock tech trees, or succession planning.

Research-only run: no `src/`, `tests/`, or `lat.md/` file was modified; nothing was committed. The persona probe script was written to `/tmp/opencode/probe-integrity-12/probe-ledger.ts` (ephemeral) so the repository tree stayed untouched. All results below were produced by actually running the commands — none are hand-authored. Bun was the working `/workspace/.tools/bun` (v1.4.4); the default `bun` in PATH is broken.

## Probe setup

| Probe | Command | Observed |
|---|---|---|
| Smoke plumbing | `export PATH="/workspace/.tools:$PATH"; bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phase advances, clock day 2 morning, `stateHash: e4f7b0d0…` |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | 1460 steps, `finalHash: 284b22173a04…`, `navCents: 24825861` |
| Fixed-seed scripted year | `bun run farmbench run --seed 1 --driver scripted_farm_year` | **exit 1**, `Canonical JSON does not allow values of type undefined` (reproduced with two distinct `FARMBENCH_DATA_DIR`s) |
| Ledger unit + property suites | `bun test tests/unit/engine/ledger.test.ts tests/property/engine/ledger.test.ts` | **6 pass / 0 fail**, 932 `expect()` calls — unbalanced, unknown, repeated, zero, P&L, trial balance, close, cash-flow windows |
| Persona probe (orientation + unbalanced + close + post-close + season + persisted read) | `bun /tmp/opencode/probe-integrity-12/probe-ledger.ts` with `FARMBENCH_DATA_DIR=/tmp/opencode/probe-integrity-12` | See stage docs; headline: post-close mutation accepted, 0 close postings in 1460 ticks, no trial-balance/closed-period observation |
| Symbol caller trace | repository grep over `src/`, `scripts/`, `tests/` | `closePeriod` → only `tests/property/engine/ledger.test.ts:128`; `trialBalanceCents` → definition + tests only; `assertLedgerBalanced` → live at `src/farmbench/engine/state/invariants.ts:698` |
| Persisted-read probe (inside persona probe) | `parsePersistedState(tamperedUnbalancedState)` | **no throw**; `assertLedgerBalanced` on the same ledger **throws** |

A transient `panic(abort())` from Bun occurred once while `/tmp` was 100% full from other processes' probes; a rerun of the identical command succeeded. No tree mirror was needed and no source was edited.

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about accounts, postings, trial balance, and any closed-period marker.
2. [Posting](02-posting.md) — `postLedgerEntry` live callers and its pre-mutation balance validation.
3. [Balance check](03-balance-check.md) — `assertLedgerBalanced` invocation on live tick/settlement paths.
4. [Trial balance](04-trial-balance.md) — `trialBalanceCents` live callers and whether the agent's view consumes it.
5. [Period close](05-period-close.md) — `closePeriod` semantics, sealing state, and production invocation.
6. [Unbalanced probe](06-unbalanced-probe.md) — injected unbalanced posting, observed rejection.
7. [Post-close probe](07-post-close-probe.md) — posting after close, observed acceptance.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day `--seed 1` evidence, cash/state reconciliation, persistence boundary.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `closePeriod` is test-only and `LedgerState` has no closed-period field; `postLedgerEntry` has no guard, so a balanced post-close posting is accepted (postings 3→4, cash 1,050,000→1,040,000).
2. **High** — `trialBalanceCents` has no live caller and is not in any public barrel; `--seed 1` observation and `get_financial_report` expose no trial balance.
3. **High** — no agent-visible closed-period status exists: `get_credit_status` returns only `{approved, product, amountCents, lagDays}` and `activity.postings` carries no period/close marker.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/finance.md#Ledger:7-11`, `lat.md/invariants.md#Invariant hub:7-11`, `lat.md/finance-night.md#Transfers and compliance:25-29`, `lat.md/tools.md#Observations:19-24`, `lat.md/tool-catalog.md#Money and risk:19-23`, `lat.md/simulation.md#Tick ordering:13-17`, `lat.md/design-decisions.md#Immutable state:19-23`, `lat.md/persistence-formats.md#Snapshot storage module:43-47`, `lat.md/cli-and-operations.md#Verification depth:37-40`.
