# Zero-acre harvest

## Contract

A zero-area harvest must not mint a negative or non-finite lot value. Money and
physical quantities are integer/safe-integer guarded
(`lat.md/core-primitives.md`), structural state must fail fast
(`lat.md/invariants.md`), and scoring must remain finite and reconcilable
(`lat.md/scoring.md`).

## Source inspected

- `src/farmbench/tools/registry-work-order-harvest.ts` (acres guard at 299-305)
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (666;
  order/field acre equality at 676-683; straw residue at 490-500; lot quantity at
  1509-1525)
- `src/farmbench/engine/state/invariants.ts` (work-order acres at 1034-1035;
  field acres at 1815)
- `src/farmbench/engine/harvest-summary.ts` (acres guard at 180)
- `src/farmbench/engine/scoring.ts#computeNav` (1141)

## Runtime observations (`seed: "1"`)

| Probe | Result | State change |
|---|---|---|
| `assertStateInvariants` on a zero-acre field alone | Pass (`field.acres` is checked finite and non-negative only) | none |
| `assertStateInvariants` on seed state after `field.acres = 0` with existing zones | `TypeError`: `field F-001 realism zone acres exceed field acres` | none |
| `harvest_field` on bare zero-acre field | `NO_CROP` (rejected) | none |
| `harvest_field` on mature zero-acre field at day 220 | `VALIDATION_ERROR` (`{fieldId, acres:0, fieldAcres:0}`) | none |
| `createHarvestWorkOrder` mature zero-acre field | `VALIDATION_ERROR` (`{fieldId, acres:0, fieldAcres:0}`) | none |
| Direct `applyHarvestCompletion` with `order.acres = 0`, `field.acres = 0` | Completes; inventory lot `L-WO-ZERO-1` has `quantity: 0`, `valueCents: 0`, unit `bu`; `residueKgHa` finite (`3873.66`); zero non-finite values | synthetic state only |
| `assertStateInvariants` on the direct-harvest result | `TypeError`: `harvest summary F-001:winter_wheat:0 has invalid acres` | rejected |
| `assertStateInvariants` with a zero-acre work order | `TypeError`: `work order WO-ZERO-1 acres must be positive` | rejected |
| `computeNav` on zero-acre state | Finite (`22169700` cents in the probe) | none |
| `scoreFarmRun(opening, zeroAcreState, 'completed')` | Finite terminal score; outcome `completed`; no non-finite bucket | none |

## Analysis

- The agent-facing path fails closed: `createHarvestWorkOrder` rejects `acres <= 0`
  with `VALIDATION_ERROR` (registry-work-order-harvest.ts:299-305), and the
  `harvest_field` tool routes through the same check.
- The direct engine settlement entry point does not reject zero acreage. It accepts
  `order.acres === field.acres === 0`, and `harvestedYieldPerAcre * field.acres`
  evaluates to zero, producing a zero-quantity and zero-value lot. That is bounded
  and finite (no negative or non-finite value), but the subsequent invariant passes
  reject the order and harvest summary, so the state is not legitimately persistable.
- The residue formula `(recoveredStrawKg * 2.47105) / field.acres`
  (`crop-completion-harvest.ts:498`) never divides by zero on this path because
  `recoveredStrawKg` is computed as `harvestResidueKgHa * field.acres * ...`, so it
  is `0` when `acres` is `0`, and the ternary skips the division. A defensive
  positive-acre guard would close the remaining direct-engine hole.

## Verdict

**Conformant on agent paths; bounded direct-engine edge.** No negative, `NaN` or
`Infinity` lot value was minted, and the score remained finite. See
[findings-and-fixes.md](findings-and-fixes.md) F-4 for the defense-in-depth fix.
