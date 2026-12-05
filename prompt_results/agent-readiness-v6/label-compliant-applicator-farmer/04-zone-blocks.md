# 84 / Stage 4 — Zone blocks

Trace: `acresForZoneCreate` validation (`registry-work-orders.ts:1792-1796`)
→ `checkZoneSprayBlocks` (`tools/work-order-label-checks.ts:363-512`) for
zoned, `checkStandardSprayBlocks` (`:514-530`, delegates with `[field.id]`)
for whole-field; activation mirror in
`activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:720-759`).

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Target-zone validation | Unknown zone ids / acre overflow refused by `acresForZoneCreate` → `zoneScopeRefusal` before any label work (`registry-work-orders.ts:1792-1809`) | source-verified | Pass |
| Per-zone annual rate | Conditions use `plot.sprayRateByProduct[product] ?? fieldAnnualApplied` per zone (`work-order-label-checks.ts:489-490`); completion stamps per-zone plots in zone commit (Stage 6) | source-verified | Pass at creation |
| Field-stage fallback | Zone stage = field stage for every zone, explicitly provisional (`:428-431`); `failed`/undefined stage omits `cropStage` (stage cuts unevaluable ⇒ pass) | source-verified | Partial (disclosed) |
| Buffer geometry | `distanceToSensitiveM = legal ?? field.distanceToWaterM` (`:426-427`); legal caller value wins (F1); water distance stands in for neighbour geometry at zone level | source-verified | **Partial — F1** |
| Plant-back state derivation | Elapsed days derived from `plantBackAppliedYear/Day` stamps when caller omits (`:440-446`); required days = max(label, field stamp) (`:449-458`); caller elapsed still wins when supplied | source-verified | Partial — F1 |
| Creation/activation parity | Creation: derived+caller legal via `sprayLegalContextWithBuffer`. Activation: legal built **only** from caller args (`registry-work-order-activation.ts:726-739`), no derivation, and only `checkStandardSprayBlocks` (field-id zone) even for zoned orders (`:740-758`) | source-verified | **Fail — F2b (activation parity)** |

## Consequences of the parity break

- A spray booked clean, then activated after a harvest is scheduled inside
  PHI or a prior spray sets REI: activation's label leg sees no
  `harvestDay`/`hoursSinceApplication` (caller supplied none) ⇒ PHI/REI
  label blocks skipped. REI *entry* is still caught separately by the
  `rei.untilTick` SAFETY_BLOCK gate (`:762-789`, with supervisor-override
  path), but PHI has no activation backstop (harvest-side PHI pricing is
  the only net — Stage 6).
- Zoned orders re-checked as whole-field at activation: per-zone annual
  plots are missed (lookup by field id), so ANNUAL_RATE can be under- or
  over-stated vs creation.

## Stage verdict: Partial

Zone validation and per-zone annual state are real at creation; activation
does not mirror creation (no derivation, standard-only check).
