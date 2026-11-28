# Stage 8 — Evidence and settlement

Does a fixed-seed year show balance and immutability holding in cash and state?

**What works (`source-verified`).** Every posting validates double-entry balance before mutation; `assertLedgerBalanced` is a live invariant on Night close, state settlement and persisted reads; `trialBalanceCents` is consumed by registered tools; `closePeriod` is a real state mutation with a live tool caller. The prompt's suspected "no closed-period guard" seam is false.

**What is broken/missing (`source-verified`).** (a) `close_period` reachable mid-year traps all later settlement (F1, **High**); (b) closed status not agent-visible (F2); (c) no post-close test (F3); (d) unbalanced base assumption (F4). Evidence labels: `source-verified` for F1–F4; `committed-artifact` for the cited test suites; **no `runtime-probed` claim** (`bun` unavailable; Node 26 only).

**Fix.** F1–F4 in `findings-and-fixes.md`; re-run a fixed-seed `--seed 1` close-mid-year probe with `bun` available to confirm the traced settlement trap at runtime.
