# 07 — Decision

## Question

Does reweighted advice change a real `plant_field` or `spray_field` work order? (Prompt: confirm a band change alters a `get_field_status`-visible decision at `--seed 1`, not just a string.)

## Result: no.

## Source chain

- `plant_field` (`src/farmbench/tools/registry/field-work.ts:255`) and `spray_field` consume field/crop/inventory/machine/weather/gate state. Neither input schema nor invocation reads `standing`, `standingWeight`, or `appliedWeighting`.
- The only consumer of the weighted value is `advisorAdvice`'s prose line (see [02](02-advice-shaping.md)); nothing in the field-work registry imports `advisories.ts` (only `observe.ts` and `info-advice.ts` do).
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:504`) reports soil/stand/prescription/water/weed state; it has no standing or advice-weight input.

## Runtime probe (seed 1)

`probes/probe-weighting-effect.seed1.ts` fixes day 120, crop `corn`, field `F-001`, identical cash and seed inventory, and changes only `debtCents` to flip the band `good → poor`:

- `get_field_status` payload hash is identical in both runs: `24159885ad7df354`.
- `plant_field` returns `QUEUED` with `workOrderId: WO-001` and identical result hash `bf6810b5a2b0f077` in both runs; both sessions end with `workOrderCount: 1` and the same `seedExpenseCents: 404800`, `seedUnits: 1340000`, `machineId: null`.
- The only difference in the advice payload is `standing`/`appliedWeighting` (and the free-advice prose line).

Thus a band change does not alter a `get_field_status`-visible or work-order decision — it is not just that the *work order* is unaffected; the observation itself is unchanged.

## Fix

Make the weight actionable: scale the advice `observation.errorBand` by the standing weight and let the price-signal sale decision (`adviceSaleDecision` in `market-advice.ts`) and any advice-gated work-order checks consume the weighted band, instead of only printing it. See `findings-and-fixes.md` F1.
