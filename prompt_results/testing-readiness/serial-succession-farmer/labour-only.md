# Labour effect only

**Docs:** `lat.md/livestock.md#Owner load and wellbeing`, `lat.md/simulation.md#Farm state and invariants`. **Source:** `engine/owner-lifecycle.ts#ownerLaborFactor:155`, `engine/owner-lifecycle.ts#requiredHiredCoverageShare`, `engine/ledger.ts#assertLedgerBalanced:223`. Evidence `S`,`R`.

## Intended behaviour

Owner capability is a labour resource: it may change capacity, not mint land or cash.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Active owner | `ownerLaborFactor = 1` `R` | guarded |
| Deceased/retired owner | factor `0` (probe: `0`); ill owner in `0..0.5` (`owner-lifecycle.ts:155-169`) `S`,`R` | guarded |
| Down-owner coverage | `requiredHiredCoverageShare = 1 − factor`; no state mutation in either helper `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
