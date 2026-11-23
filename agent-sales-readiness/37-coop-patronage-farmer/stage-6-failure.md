# Stage 6 — Failure

The persona records a co-op failure and expects equity to be wiped and NAV reduced, not just a notice. **This works as real state mutation:** `writeDownCoopFailure` clears the `coop_equity` ledger asset through a balanced loss posting, zeroes `coop.equityCents`, appends a `COOP_FAILURE` notice and marks the year so it cannot fire twice. The documented "unpaid grain check" exposure leg, however, is never populated by any producer.

## What works

- `writeDownCoopFailure` (`src/farmbench/engine/coop-system.ts:146-216`) is a live Night-path helper: it is called by `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:19,98`) which runs at `src/farmbench/engine/finance-system.ts:118`, and can be triggered from the public tool `record_coop_failure` (`src/farmbench/tools/registry/finance.ts:1565-1597`), which writes `COOP_FAILURE_PREFIX` into `programsState.applications` (`:1580-1595`). [[lat.md/community-welfare#Cooperatives]]
- The write-down is a real double entry: it computes the full `coop_equity` ledger balance (`:170-173`) and posts `losses` debit / `coop_equity` credit when positive (`:174-193`), specifically to avoid a stale asset inflating NAV (comments `:166-169`).
- State and NAV effects are decisive: `coop.equityCents` is set to 0 (`:209-215`), which makes `defaultPricers.coopEquity` return 0 (`src/farmbench/engine/scoring.ts:86-87`); the year is stamped with `COOP_FAILURE_WRITTEN_PREFIX` via `withApplications` (`:159-160,210`) so a second call is a no-op (`:151,160`).
- `tests/unit/tools/wave-c-coop.test.ts:244-262` asserts zeroed state and ledger equity, the increased `losses` balance, the notice, a balanced ledger and idempotence.

## What is broken or missing for an AI agent

- **The unpaid-check exposure leg is dead.** `coopFailureExposure` (`src/farmbench/engine/coop.ts:142-158`) is called with `unpaidCheckCents` read from `programsState.funds['coop_unpaid_check_<year>']` (`coop-system.ts:161-165`), but a repository-wide search finds **no writer** for that key in `src/`; the notice always reports zero unpaid checks (`:205`). The design claim that "unpaid grain checks stay exposed" (`coop.ts:6-7`) cannot be observed by the agent.
- **Failure cannot be observed before it posts.** `record_coop_failure` writes the marker without any tool exposing pending failure state; the `coop` observation slice (`src/farmbench/engine/observe.ts:512-517,1251-1262`) has no failure flag, so an agent cannot distinguish a healthy co-op from one already marked for tonight's write-down until the notice appears.
- `coopFailureLossCents` (`src/farmbench/engine/coop-system.ts:16-18`) is a published no-op estimator with **no production caller** — only the co-op test files and barrels — so there is no pre-loss preview for planning. [[lat.md/finance#Obligations, tax, and bankruptcy]]

## How to fix

- Populate `coop_unpaid_check_<year>` when a co-op-directed grain delivery is booked (or delete the exposure leg from the docs/notice if the mechanic is intentionally unmodeled), and add a test asserting the notice reports a non-zero unpaid check after such a delivery.
- Add `failurePending`/`lastFailureYearIndex` to the coop view in `observe.ts:512-517,1251-1262` so the agent sees a recorded failure before the Night sweep.
- Either wire `coopFailureLossCents` into a read-only `get_coop_failure_exposure` tool or remove it from the public barrel; do not leave a published estimator with no caller.

## Evidence

Source-verified: `coop-system.ts:16-18,146-216`; `coop.ts:142-158`; `tools/registry/finance.ts:1565-1597`; `lending-night.ts:19,98`; `finance-system.ts:118`; `scoring.ts:86-87`; `observe.ts:512-517,1251-1262`; `wave-c-coop.test.ts:244-262`; no `coop_unpaid_check` writer in `src/`. Fixed-seed `--seed 1` no-op probe has no co-op seam; see folder README.
