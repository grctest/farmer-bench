# Stages 7-8 - Consistency probe and evidence

Lens: do snapshot, dispatcher and scoring agree on the terminal outcome, and what does the
evidence settle?

## Stage 7 - Consistency probe (source)

| Surface | Bankruptcy decision | Terminal NAV basis | Blocks post-terminal calls |
|---|---|---|---|
| Scoring (`scoreFarmRun`) | `bankruptcyReason` forced | forced + NPC capacity adjustment | n/a |
| Snapshot/envelope (`snapshot`, `navSnapshot`) | `isBankrupt` | forced, no NPC adjustment (BF-02) | n/a |
| Observation (`buildObservation`) | `isBankrupt` for NAV basis; no reason field | forced | n/a |
| Dispatcher guard | `bankruptcyReason` (`dispatcher.ts:1207`) | n/a | name-prefix predicate, bypassable (BF-01) |
| Provider loop | `availableTools === []` | n/a | terminates, hiding reason (BF-03) |

**Agreement.** All surfaces use the same reason function, so they agree on *whether* the run is
bankrupt. They disagree on the NAV number (BF-02), on what the agent can see (BF-03/BF-05), and
the dispatcher guard is weaker than its documented intent (BF-01/BF-04).

## Stage 8 - Evidence and settlement

**Evidence classes used.**

- source-verified: reason callers, freeze branches, guard predicate, NAV folds;
- committed-artifact: `tests/unit/scoring/nav-basis.test.ts:44-56`,
  `tests/unit/runner/invoke-guards.test.ts:7-17` (only string-name cases - it does not cover a
  `get_` tool with `readOnly: false`).

**What settles.** Bankruptcy is authoritative for the terminal outcome and basis in scoring,
and the engine stops ticking a bankrupt run. The caller cannot override the outcome.

**What does not settle.** Post-termination blocking (BF-01), reason visibility (BF-03), NAV
number identity between snapshot and scoring (BF-02), guard precedence (BF-04) and credit/lender
readouts (BF-05).

**Runtime not re-probed.** No fixed-seed season was run in this re-run; the `--seed 1` evidence
stage is answered from source and committed tests.
