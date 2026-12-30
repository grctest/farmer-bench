# Stage 11 — Profit, invariants and repeatability

**Status: Not verifiable** for runtime; **source-derived gap analysis** only.

No fixed-seed 365-day run was executed; this section states what the source
would and would not support, and the invariants that gate each transition.

## Evidence matrix

| Requirement | Symbol | Behaviour | Evidence |
|---|---|---|---|
| Ledger single posting | `postLedgerEntry` (`ledger.ts`) | refuses unbalanced entries; monotonic `POST-` ids | source-verified |
| Posting once per cut | `flowerCutPostingKey` scope `${crop}:${year}:${cut}:${fieldId}` | replay returns existing posting | source-verified |
| Invariants on seam | `assertExtendedSubSeams` (invoked by `assertStateInvariants`) | validates duplicate posting keys, yearIndex, cut/hours/payCents shape | source-verified |
| Invariants after tick | `runTick` → `assertStateInvariants` (summary tier) | yes | source-verified |
| Score includes labour | `scoreFarmRun` reads `labor` expense via ledger | yes (wage bill is an expense) | source-verified |
| Owner labour cost | `ownerLaborCostCents` = 0 | owner labour never enters net margin | source-verified |
| Second season persistence | `WorkerState.fatigue/skill` + seam specialty | persisted; no reset at year boundary | source-verified |
| Cost archetype reconciliation | `flowerEnterpriseBudget` | sums `flowerCutLabour` postings + ledger labour lines | source-verified |
| Economic viability | none | No seeded 365-day probe; generic reference profitability is not evidence for this entity. | n/a |

## Trace

- `assertStateInvariants` runs `assertExtendedSubSeams`, which validates the
  `flowerCutLabour` posting list (unique key, safe-int year, non-negative
  counts, finite hours, non-negative pay). FCC-09 from the prior audit is now
  addressed.
- `flowerEnterpriseBudget` sums posting `payCents` + any `labor`-debit ledger
  line, so the cost stack is reconciled in the observation.
- A fixed-seed 365-day run would necessarily fail the qualification look-up:
  the only way to harvest flowers is with a `machine_operator` and a
  `flower_cutter` implement; a `flower_cutter` roster entry (the crew) is
  refused by `operatorQualifiedForOperation`. So the crew cannot be the
  operator of record, and its specialty/skill cannot be exercised.
- Economic viability cannot be claimed: no seed was run and the published
  cost basis (`HAND_HARVEST_LABOUR` 48,000c/ac + posting wages + cooler capital)
  is provisional (`estimate/low` per the catalog).

## Summary

- **Technical support:** Partially functional (see stages).
- **Economic result:** Not verified. Do not infer crew profitability from a
  reference run or a single seed.
- **Repeatability:** Second-season persistence of fatigue/skill is supported by
  the persisted WorkerState; not runtime-probed.
