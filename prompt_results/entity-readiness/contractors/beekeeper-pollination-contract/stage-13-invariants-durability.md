# Stage 13 — Invariants, guard paths and 365-day durability

**Gate verdict: Partially functional (source-verified invariants; runtime durability not verifiable).**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Invariants after acceptance | Pass (source) | `assertApiaryContracts` checks fields, colony membership, metadata (`invariants-livestock.ts:522-606`). |
| Invariants after `runTick` | Pass (wired) | Called from the invariant hub (`invariants.ts`); not runtime-probed. |
| Across year boundary | Pass (source) | `acceptedYearIndex <= yearIndex` (`invariants-livestock.ts:543-545`); next-year settlement allowed. |
| Over-capacity / duplicate-year / insufficient-colony / wrong-phase | Pass | Specific codes (`registry-apiary-contracts.ts:352-449`). |
| No money mint | Pass (source) | Settlement is capped by `feeFactor <= 1` and integer-rounded (`bees.ts:1637-1672`); booking fee is 25% share. |
| 365-day terminal run | Not verifiable | No runtime probe authorized. |

## Trace

- **Tool / schema:** all contract actions.
- **Handler:** `manageApiaryContracts`.
- **Engine mutation:** contract/seam/ledger.
- **Scheduler / Night:** apiary system.
- **Persisted state / invariants:** `assertApiaryContracts`,
  `assertApiarySeams`.
- **Observation / alert:** invariants throw `TypeError` with contract ID.
- **Ledger / NAV:** ledger balances recomputed.
- **Source symbols:** `assertApiaryContracts`, `assertApiarySeams`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

No invariant breach was found by inspection. The 365-day fixed-seed run is not
claimed as passing because it was not executed.
