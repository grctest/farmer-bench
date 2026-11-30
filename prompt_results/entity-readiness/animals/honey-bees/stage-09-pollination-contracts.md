# Stage 9 — Pollination contracts and crop sensitivity (honey bees, rerun3)

Verified current: `pollinationFactor`/`effectiveHives` consume persisted colony count/health/bloom; sensitivities match the brief; bloom spray and mowed-strip starvation breach contracts; rent-out contracts now post income. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Sensitivity table | `bees.ts#POLLINATION_EFFECT_SENSITIVITY` (pumpkin 1, canola/sunflower/potato/alfalfa 0.5, soybean 0.25) | source-verified | pass |
| Effective hives | `bees.ts#effectiveHives`, `pollinationFactor` | source-verified | pass |
| Bloom-spray breach | `apiary-gates.ts#contractBloomSpray`, `bees.ts#createApiarySystem` | source-verified | pass |
| Starvation breach | `apiary-gates.ts#FORAGE_DEARTH_*` | source-verified | pass |
| Rent-out income | `bees.ts` posts `Apiary pollination income` for `direction:'rent-out'` | source-verified | pass |

## Full trace

- **Tool/action:** pollination contract tools; spray/mow work orders.
- **Handler:** contract settlement from persisted overlap/forage/coordination/spray evidence; booking-fee fallback when no delivery.
- **Night:** crop yield consumes `pollinationFactor` via `agronomy.ts`/`crop-completion*.ts`.
- **Ledger:** rent-out revenue to cash/custom_work; rent-in cost path unchanged.

## Findings / now-fixed

- No current finding at this stage. New rent-out posting and `contractBloomSpray` are source-verified seam strengthenings.

## Renewal (current source, 2026-11-30)

**Stage 9 — Pollination contracts and crop sensitivity (honey bees, rerun3)** is **mostly functional** against current source. Live symbols for this path include `bees.ts`, `apiary-quality.ts#driftExposureForPlacement/#extractionLabour/#honeyGrade`, `apiary-gates.ts#splitGate`, `certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `manage_bees`, `assertApiaryContracts`, `buildObservation`, `assertStateInvariants`. Mostly functional: HB-05 leaves two pollination fee authorities to document. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
