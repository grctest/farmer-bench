# Stage 5 - Targeted intervention (beneficials, wildlife, pests, labels)

Do paid controls change live damage/yield, and do rejected treatments preserve a
retry path?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status` each registered once; spray through `spray_field` work orders | source-verified | pass |
| Reachable - beneficials | valid beneficial id, crop-target compatibility, cash/input lot (`INSUFFICIENT_INVENTORY` when a named lot is missing/empty), release cap (`RECORD_CAP_EXCEEDED`) (`beneficials.ts#releaseBeneficials`) | source-verified | pass |
| Reachable - wildlife | valid control id, no duplicate active control, per-field cap, cash (`installWildlifeControl`, `wildlife.ts:669`) | source-verified | pass |
| Reachable - payback | optional `requireEconomicPayback` returns `BELOW_ECONOMIC_THRESHOLD` before charging (`wildlifeTreatmentDecision`) | source-verified | pass |
| Executed - beneficials | `crop_protection`/`cash` posting, release record with persistence, optional lot decrement | source-verified | pass |
| Executed - wildlife | control record + `crop_protection`/`cash` posting; controls with zero efficacy are pruned | source-verified | pass |
| Effective - beneficials | `beneficialFieldFactor` is a trailing factor in `agronomy.ts#fieldPestQuality` while releases are active (`beneficials.ts:275`, `field-work.ts:789`) | source-verified | pass |
| Effective - wildlife | `wildlifeFieldFactor` enters agronomy loss at `agronomy.ts:1693` and the wildlife status readout (`tools/registry/wildlife.ts:200`); `controlEfficacy` decays over time | source-verified | pass |
| Effective - pests | `advancePestPressure` runs in the agronomy tick (`agronomy.ts:914`); pest thresholds and resistance live in `pests.ts` | source-verified | pass |
| Effective - labels | `checkApplicationLabel` (`application-constraints.ts`) enforces PHI/REI/water buffers/pollinator protection/crop-stage cut-offs; rejects are non-destructive (work order not applied) | source-verified | pass |
| Observable / recoverable | `get_wildlife_status`, pest alerts, label rejection reasons in canonical order, `enablingTool` hints | source-verified | pass |
| Settled / durable | control and release records persist with efficacy decay; costs post once | source-verified | pass |

## Trace

- Public tools: `release_beneficials`, `scout_wildlife`, `install_wildlife_control`,
  `get_wildlife_status`, `spray_field`.
- Handler: `releaseBeneficials` (`beneficials.ts:133`), `installWildlifeControl`
  (`wildlife.ts:669`), `advancePestPressure` (`pests.ts`), label check
  (`application-constraints.ts#checkApplicationLabel`).
- Engine mutation: `field.beneficials`, `field.wildlife.controls`, pest pressure
  state, ledger.
- Scheduler/Night: spray work orders; pest pressure advanced by the agronomy system.
- Observation: wildlife status, pest alerts, label rejection reasons.
- Ledger/NAV: control and input costs to `crop_protection`.

## Notes

- Beneficial and wildlife factors are trailing multipliers, so runs without releases
  are bit-identical.
- Efficacy decay means a control is not a permanent answer; re-installation is
  capped and charged again.
