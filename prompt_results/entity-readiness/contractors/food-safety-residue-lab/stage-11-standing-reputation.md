# Stage 11 - Standing and reputation

Verdict: **Functional, standing-neutral beyond the fine.** A residue failure records a compliance violation but moves no buyer or herd band.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Positive screen records a violation | `recordViolation(feeState, { kind: 'residue_test' })` (`food-safety-residue-lab.ts:176-179`) | source-verified |
| `recordViolation` changes no standing | `compliance.ts#recordViolation:1066-1100` appends a violation only | source-verified |
| No reputation read in the gate | `lotConsumptionBlock`, `apiarySaleBlocked` read no reputation | source-verified |
| No buyer band overrides a screen | `residueTestOutcome` reads withdrawal/traceability only | source-verified |
| A failed test does not improve standing | nothing writes a positive band | source-verified |
| Honey buyer standing has a residue counter field | `invariants-livestock.ts:478-480` validates `apiary.buyerStanding.residueViolations` | source-verified |

## Trace

Positive screen -> violation record -> (no band). Honey violation -> colony flag -> sale block.

## Notes

- The `buyerStanding.residueViolations` field exists in apiary state, but the lab tool does not write it; any claimed effect there has no live caller. Flagged explicitly as requested.
