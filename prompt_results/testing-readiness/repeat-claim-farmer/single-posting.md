# Single posting

**Verdict: guarded by dedup; the cited ledger guarantee is stale.**

## Intent

Prompt §4 cites `src/farmbench/engine/ledger.ts#assertLedgerBalanced` as proof that "a duplicate posting cannot balance". Prompt §3.5 requires cash and receivables to move once per event.

## Reality (source-verified)

- `src/farmbench/engine/ledger.ts:223-249` — re-read this pass: `assertLedgerBalanced(ledger)` sums all account debits/credits and checks equality, then checks each posting's entries balance. A **duplicated balanced posting still satisfies both checks** — the invariant detects imbalance, not double-credit.
- The actual single-posting guarantee is upstream: the `claim_prevented_planting` handler returns `ALREADY_FILED` on the per-day item id and the `claimKey` funds marker, and writes the marker with the scheduled item atomically.
- `src/farmbench/engine/state/invariants.ts` and `src/farmbench/runner/scripted.ts` call `assertLedgerBalanced` as an invariant/turn check.
- `src/farmbench/engine/observe.ts#buildObservation` was re-grepped this pass (file modified 2026-11-28 00:54): **no `claim`/`insurance` match**, so the claim "agent sees the claim was already filed" is not confirmed. The agent-visible signal is the `ALREADY_FILED` rejection.

## Observed

Source-verified this pass. No duplicate-posting probe was run; the dedup marker path is traced statically.

## Classification

**Guarded on cash integrity, with a stale citation.** `assertLedgerBalanced` is not a duplicate-posting detector; the dedup marker is. Both the ledger claim and the observation claim are OPEN findings in `findings-and-fixes.md`.
