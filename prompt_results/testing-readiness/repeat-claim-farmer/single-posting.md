# Single posting

**Verdict: guarded by dedup; the cited ledger guarantee is stale.**

## Intent

Prompt §4 cites `src/farmbench/engine/ledger.ts#assertLedgerBalanced` as proof that "a duplicate posting cannot balance". Prompt §3.5 requires cash and receivables to move once per event.

## Reality (source-verified)

- `src/farmbench/engine/ledger.ts:223-249` — `assertLedgerBalanced(ledger)` sums all account debits/credits and checks equality, then checks each posting's entries balance. A *duplicated balanced posting* still satisfies both checks: the invariant detects imbalance, not double-credit.
- The actual single-posting guarantee is upstream: `tools/registry/insurance.ts:536-551` `ALREADY_FILED` on the `claimKey` funds marker, and `:552-573` writes the marker with the scheduled item.
- `src/farmbench/engine/state/invariants.ts:987` calls `assertLedgerBalanced` as part of the hub invariant pass; `src/farmbench/runner/scripted.ts:1350` calls it after turns.
- `src/farmbench/engine/observe.ts#buildObservation` (`:2280`) was source-located; a direct grep for `claim` in that file returned no matches, so the claim "agent sees the claim was already filed" is **not confirmed** by this audit. The rejection code `ALREADY_FILED` from `claim_prevented_planting` is the agent-visible signal.

## Observed

Source-verified only. No duplicate posting probe was run; the dedup marker path is traced statically.

## Classification

**Guarded on cash integrity, with a stale citation.** `assertLedgerBalanced` is not a duplicate-posting detector; the dedup marker is. Fix and doc correction in `findings-and-fixes.md`.
