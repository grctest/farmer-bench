# 07 — Invariant check

## Question
Does `assertCoverageInvariants` hold after each zone commit?

## Documented intent
Docs: `assertCoverageInvariants` checks runs sorted/non-overlapping and acres-exact progress.

## Source-verified trace
`work-orders.ts#assertCoverageInvariants`:1143-1184 checks doneAcres ∈ [0,acres], `progressPct = doneAcres/acres*100`, integer non-empty runs and lexicographic non-overlap. Live calls are inside `advanceWorkOrder` at :966 and :1056 — **not** in the zone-commit loop `scheduler/index.ts`:974-1013.

## Runtime probe
Not probed.

## Verdict
**PARTIAL (Medium):** invariants are asserted on the advance path, but not at the commit site the prompt asks about. Zone commits change `committedZones` and field scalars, not `coverage` runs, so the invariant is not invalidated — but the 'after each commit' claim is false.

## Finding and fix
Call `assertCoverageInvariants(committed)` after each zone commit, or amend the claim to 'each advance'.

**Fix:** Medium
