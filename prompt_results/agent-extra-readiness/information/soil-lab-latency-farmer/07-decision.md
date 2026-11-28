# Stage 7 — Decision

## Contract

An available credit must change a real nitrogen rate chosen by `fertilise_field`.

## Implementation and live-caller chain

`get_corn_mrtn_n_rate_band` (`observe.ts:659-823`) subtracts `nitrateCreditLbAc` from the band (`:771,775`) and labels reasons (`:787-809`). It accepts `previousCropId`/`previous_crop` (`:662-666`). `createFertilizerWorkOrder` (`tools/registry-work-orders.ts:903-972`) derives its rate only from caller args or planned prescriptions (`:942-969`) and never reads `field.soilTests` or `soilTestNitrateCredit`.

## Evidence

- **source-verified:** both caller chains; no cross-edge into `registry-work-orders.ts`.
- **runtime-probed:** seed 1 `get_corn_mrtn_n_rate_band({field_id, previousCropId:'soybean'})` → `OK`, credit `available:false` while test pending.

## Verdict

**Broken — [S2](findings-and-fixes.md):** the only decision effect is an advisory band; the real work-order rate is unchanged.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
