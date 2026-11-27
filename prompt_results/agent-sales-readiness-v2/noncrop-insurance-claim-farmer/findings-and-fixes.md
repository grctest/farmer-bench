# Findings and fixes — non-crop insurance claim farmer

## F-01 — `asset` loss fallback bypasses event magnitude (High, mint defect)

- Evidence: `deriveNonCropLossCents` (`engine/non-crop-insurance.ts:537-605`) tries an incident (`:547-571`) then a matching event (`:573-597`), but when neither is found it returns `lossCents = min(asset.valueCents, policy.sumInsuredCents)` from `insuredAssetValueCents` (`:598-603`, `:512-534`). `resolveNonCropLoss` accepts that evidence (`engine/non-crop-insurance.ts:608-637`) and `tools/registry/insurance.ts:1051-1054,1106-1113` never checks `evidence.source`; `eventLossCents`/`eventMagnitude` (`engine/events-breadth.ts:121-142,56-67`) are only used in the event branch.
- Impact: a policyholder with a valid encoded policy and no damage event can file a claim that pays up to the sum insured (after coinsurance/deductible), contradicting the lens's "bounded by priced event magnitude" requirement.
- Fix: remove the `asset` fallback from `deriveNonCropLossCents` (or return `null` with a `NO_LOSS_RECORD` code), and require `evidence.source === 'incident' || 'event'` in `claim_non_crop_loss` before computing `claimPayoutCents`. Asset value should remain only as the exposure basis for `eventLossCents`, never as a loss.

## F-02 — Crop-policy `claimNoticeMet` attestation field (Low, scope-adjacent risk)

- Evidence: `engine/insurance-engine.ts:125` declares `readonly claimNoticeMet?: boolean` on a policy record; `:745` checks `if (policy.claimNoticeMet !== true)` when settling a claim. This is a different (crop) insurance seam from the non-crop claim tool, which correctly derives the notice from `currentDay` (`tools/registry/insurance.ts:1045,1088`).
- Impact: an equivalent caller-attested notice flag exists elsewhere in the insurance family and could be mistaken for the non-crop gate; out of scope for direct non-crop cash, but a drift risk.
- Fix: derive the crop-policy notice flag from persisted loss/report days as the non-crop path does, and delete the optional boolean field once all writers are migrated.

## F-03 — Indemnity capped by current cash implicitly through duplicate guard only (Low, informational)

- Evidence: the claim tool posts without an explicit affordability check (`tools/registry/insurance.ts:1130-1146`); the duplicate guard is keyed by policy/reference/year (`:1067-1084`). Once F-01 is fixed, payout is bounded by `min(carried, sumInsured)` and coinsurance (`:118-141,130-133`).
- Impact: low; noted for completeness after the main defect is resolved.

## F-04 — No fixed-seed runtime proof captured (Medium, evidence gap)

- Evidence: `bun src/farmbench/cli.ts run --seed 1` attempted five times; all aborted with injected `EIO` on CLI command modules before dispatch. No non-crop claim counterfactual was identified in `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`).
- Impact: no committed artifact shows a single bounded indemnity landing in cash on seed 1, nor the `ALREADY_FILED` response under a duplicate claim.
- Fix: add a non-proxy counterfactual with an active event arm, a no-event arm and a duplicate-claim arm; assert cash delta equals the event-magnitude-bounded payout, the no-event arm is denied after F-01 is fixed, and the duplicate returns `ALREADY_FILED` with zero delta. Rerun the CLI probe on a fault-free host.

## Verified working (not findings)

- Encode/decode round-trip with validation (`non-crop-insurance.ts:354-435`) and ten decode callers.
- 0.8 coinsurance requirement and 62.5% half-coverage recovery (`non-crop-insurance.ts:60,67-80`; `calibrated` example in `lat.md/enterprise-economics#Upkeep, insurance, and lending`).
- 30-day notice enforced from the engine clock with caller reported day overridden (`claimNoticeMet` at `:103-115`; `insurance.ts:1045,1088`).
- Caller loss hint clamped to state-derived evidence and policy sum insured (`non-crop-insurance.ts:617-630`).
- Single balanced cash posting, standing-neutral, duplicate guard and claim count (`insurance.ts:1067-1084,1130-1165`).
