# Stage 5 — Claims

**Current state: money-safe and codes reachable; discovery gaps remain.**

- `report_crop_loss` (72-hour notice, adjuster hold, document completion) calls `rmaClaimTimeliness` (`src/farmbench/engine/insurance-engine.ts:576`); the Dec-10 hard cutoff yields `CLAIM_LATE` (`src/farmbench/engine/observe.ts:946-968`).
- `appeal_insurance_denial` requires a recorded denial and derives the amount from policy terms, ignoring caller overrides (`src/farmbench/tools/registry/insurance.ts:362-485`).
- `claim_prevented_planting` requires a real policy, eligible active event and filed acreage report (`:246-356`).
- `claim_non_crop_loss` is evidence-derived with a clamped hint and recovery cap (`src/farmbench/engine/non-crop-insurance.ts:386-509`).
- `apply_grant` prerequisites are now described but rejections still lack an `enablingTool` hint (RF-9); two divergent disaster paths share a pool (RF-13).

Domain rejections map to `rejected` via `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`. Source-verified, runtime not re-probed.
