# Findings and fixes — non-crop insurance claim farmer

Severity-ranked; each finding is **source-verified**, **runtime-probed**, or **committed-artifact**.

## F-01 — `asset` loss fallback bypasses event magnitude (High, mint defect) — source-verified

`engine/non-crop-insurance.ts#deriveNonCropLossCents` (`:537-605`) tries an incident (`:547-571`) then a matching event (`:573-597`), but when neither is found it returns `lossCents = min(asset.valueCents, policy.sumInsuredCents)` from `insuredAssetValueCents` (`:598-603`, `:512-534`). The claim tool (`tools/registry/insurance.ts:1051-1054,1106-1113`) reports `lossSource` (`:1079,1187`) but never gates on it; `eventLossCents`/`eventMagnitude` (`engine/events-breadth.ts:121-142,56-67`) are used only in the event branch. A policyholder with a valid encoded policy and no damage event can file a claim paying up to the sum insured after coinsurance/deductible.
**Fix:** remove the `asset` fallback (or return `null` with `NO_LOSS_RECORD`) and require `evidence.source === 'incident' || 'event'` in `claim_non_crop_loss` before computing `claimPayoutCents`. Keep asset value only as the exposure basis for `eventLossCents`.

## F-02 — Crop-policy `claimNoticeMet` attestation field (Low, scope-adjacent risk) — source-verified

`engine/insurance-engine.ts:125` declares `readonly claimNoticeMet?: boolean` on a crop policy record; `:745` checks `if (policy.claimNoticeMet !== true)` at settlement. This is a different seam from the non-crop claim tool, which correctly derives notice from `currentDay` (`tools/registry/insurance.ts:1045,1088`; `engine/non-crop-insurance.ts:103-115`). An equivalent caller-attested flag exists in the same insurance family and could be mistaken for the non-crop gate.
**Fix:** derive the crop-policy notice flag from persisted loss/report days as the non-crop path does, and delete the optional boolean once writers migrate.

## F-03 — Indemnity not explicitly affordability-checked (Low, informational) — source-verified

The claim tool posts without an explicit affordability check (`tools/registry/insurance.ts:1130-1146`); the duplicate guard is keyed by policy/reference/year (`:1067-1084`). After F-01, payout is bounded by `min(loss, sumInsured)` and coinsurance (`engine/non-crop-insurance.ts:67-80,118-141`).
**Fix:** no engine change required once F-01 lands; noted for completeness.

## F-04 — No fixed-seed season proof captured (Medium, evidence gap) — committed-artifact / runtime-probed

`bun src/farmbench/cli.ts run --seed 1` could not run (Bun absent; Node aborts on `bun:` imports). No non-crop claim counterfactual appears in `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`, 120 lenses) or `docs/reference/scripted-year-baseline.json`. No committed artifact shows a single bounded indemnity or the `ALREADY_FILED` duplicate response on seed 1.
**Fix:** add a non-proxy counterfactual with an active-event arm, a no-event arm and a duplicate-claim arm; assert cash delta equals event-magnitude-bounded payout, the no-event arm is denied after F-01, and the duplicate returns `ALREADY_FILED` with zero delta. Rerun the CLI probe on a fault-free host.

## Now fixed since the original audit (verified, not findings)

- Encode/decode round-trip with validation exists (`engine/non-crop-insurance.ts#encodeNonCropPolicy` `:354`, `#decodeNonCropPolicy` `:395`) with ten decode callers.
- 0.8 coinsurance requirement (`:60`) with 62.5% half-coverage recovery via `coinsurancePenaltyFactor` (`:67-80`), matching `lat.md/enterprise-economics#Upkeep, insurance, and lending`.
- 30-day notice is enforced from the engine clock (`CLAIM_NOTICE_DAYS` `:100`, `claimNoticeMet` `:103-115`), with a caller reported day overridden (`tools/registry/insurance.ts:1045,1088`).
- Caller loss hint is clamped to state-derived evidence and policy sum insured (`non-crop-insurance.ts#resolveNonCropLoss` `:608-637`).
- Single balanced cash posting, standing-neutral, duplicate guard and claim count (`insurance.ts:1067-1084,1130-1165`).
- `claim_non_crop_loss` is exposed (`tools/registry/insurance.ts:971`).

## Verified working (not findings)

- `engine/events-breadth.ts#eventMagnitude` (`:56-67`) and `#eventLossCents` (`:121-142`) bound event-branch recovery by priced magnitude and exposure.
- The tool reports `lossSource` in its response, so an agent can see which evidence branch was used — it just does not reject the unsafe branch (F-01).
