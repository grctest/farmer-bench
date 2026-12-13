# Gate 4 - Propagating

Verdict: **Partially functional.** Sclerotinia propagates between sunflower and dry bean through the shared host group and profile; shared-bin spread cannot occur because dry-bean lots cannot enter bins; the unharvested carryover path is unreachable.

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for rotation),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (successor), `spray_field`, `store_grain` |
| Registration and availability predicate | standard |
| Handler | `crop-completion.ts#applyPlantCompletion`; `agronomy.ts#createAgronomySystem` |
| Engine mutation | successor planting fitness and rotation quality; pest pressure |
| Scheduler/Night caller | agronomy, Night |
| Persisted state | `fieldHistory`, `weedSeedbank`, lot risk indexes |
| Observation/alert | head-rot alert, rotation hints |
| Recovery action | longer rotation, fungicide |
| Buyer/disposal gate | grade gates |
| Ledger/NAV settlement | successor yield/grade |
| Source symbols | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (dry_bean and sunflower `sclerotinia`), `#rotationPathogenPressure`, `#refinedRotationQualityFactor`, `#ROTATION_INTERVAL_YEARS` (dry_bean 3, sunflower 2); `pests.ts#PEST_PROFILES.dry_bean_sclerotinia`; `field-history.ts#withPlantingHistoryQuality` (no caller) |
| Evidence class | source-verified |

## Paths

1. Sunflower -> dry bean: host-group pressure over `interval x 2` seasons plus 0.12 per consecutive host season; management-quality multiplier `1 - 0.08 x pressure`; shared pest profile drives infection pressure. Live.
2. Dry bean -> sunflower: symmetric.
3. Shared bin: unreachable (a dry-bean lot is refused by `store_grain`).
4. Unharvested carryover: unreachable (no yield-less history row is written), so the 6% successor haircut and the `unharvested_dry_bean` alert cannot fire.
5. Dry bean is itself a legume: it banks a 15 lb/ac N credit for the following crop at termination (`LEGUME_N_CREDIT_LB_AC.dry_bean`), which is a positive propagation path.
