# Stage 4 - Bounded recovery: what actually caps the indemnity

Lens question: *is the indemnity capped by the priced event magnitude rather than a caller loss figure?*

## What the docs say

- `lat.md/events-markets.md#Event magnitude and breadth`: `eventMagnitude` scales severity and `EVENT_MAGNITUDE_CEILING` caps it; `eventLossCents` "caps overlapping compoundFactor at 2 and never exceeds the quoted exposure".
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`: non-crop cover is punitive when underinsured.
- `lat.md/information-programs.md#Insurance`: `claimPayoutCents` handles other lines; caller assertions cannot set an indemnity.

## The live code path

- Caller hint: `resolveNonCropLoss` (`non-crop-insurance.ts` 697-726) rejects a non-positive or over-sum-insured hint and otherwise uses `min(hint, evidence.lossCents)`.
- Evidence: `deriveNonCropLossCents` (626-694):
  - incident: `min(playbook.lossPerDayCents * max(1, elapsedDays), assetValue ?? sumInsured, sumInsured)` (636-661);
  - event: `min(eventLossCents({eventId, severity, exposureCents: assetValue}), assetValue, sumInsured)` (662-686);
  - asset: `min(assetValue, sumInsured)` (687-692).
- Observed-loss gate: `insurance.ts#nonCropObservedLoss` (129-168) returns `null` for the `asset` source, so bare ownership is refused (`NO_LOSS_RECORD`).
- Payout: `claimPayoutCents` (118-149) -> coinsurance -> deductible.

## What works

- **A caller loss figure cannot raise the indemnity.** The hint is clamped to the engine evidence (`min(hint, evidence.lossCents)`, 716-719), and an absurd hint is rejected (`INVALID_AMOUNT` when above sum insured, 710-712).
- **Bare asset ownership is not a loss at the public tools.** `deriveNonCropLossCents` has an asset fallback, but both `get_non_crop_insurance` (1148-1162) and `claim_non_crop_loss` (1531-1546) run it through `nonCropObservedLoss`, which returns `null` for `asset` and answers `NO_LOSS_RECORD`. Probed at seed 1: claiming with only `lossCents` on an owned tractor returned `NO_LOSS_RECORD` and no cash moved (the shipped fixture asserts the same shape).
- **Event losses are magnitude-bounded.** `events-breadth.ts#eventLossCents` (128-149) multiplies exposure by `min(1, eventMagnitude(...))`, with `EVENT_MAGNITUDE_CEILING` 1.5 and `compoundFactor` clamped to 2. Event evidence therefore cannot exceed the quoted exposure, and the claim additionally caps at asset value and sum insured.
- **Payout is capped by carried and sum insured** (`claimPayoutCents` 138-141).

## What is broken or missing

**H - incident evidence bypasses the priced event magnitude and is not tied to the insured asset.**
The incident branch prices `playbook.lossPerDayCents * elapsedDays`, not the event's magnitude and not any recorded damage. Any incident id backs any policy: the stage-4 probes at seed 1 opened a `barn_fire` incident and claimed 45,000c on a utility tractor; `open_incident` (`tools/registry/emergency-response.ts` entry 95.1 -> `engine/emergency-response.ts#openIncident` 364-436) is a public, phase-legal, costless tool with no asset argument. Because `elapsedDays` grows, waiting inside the 30-day window increases the documented loss up to the asset value or sum insured. The incident's own costs (7,500c to contain a barn fire, or 45,000c per deadline if ignored) are charged once per incident, while the claim pays once per policy - so containment leaves a net positive even on one policy and multiplies across policies.

**H - one incident pays every policy, with no per-incident settlement.**
The settled key is `noncrop_claim_settled:<policyId>:<reference>:<year>` (`non-crop-insurance.ts#nonCropSettledClaimKey` 374-380). Probed at seed 1 with two tractor policies and one `barn_fire` incident: both claims returned `OK` and paid 45,000c each (90,000c from one incident). Twelve retained incidents (`emergency-response.ts#MAX_INCIDENTS` = 12) multiply that by the number of policies.

**H - the policy outlives the asset and pays on the ghost.**
`insuredAssetValueCents` (570-591) returns `null` after a sale, so the incident cap becomes `policy.sumInsuredCents` and `nonCropRequiredCents` falls back to the persisted `sumInsured * 0.8` (607-623). Probed at seed 1: `sell_machine` on `utility_tractor_75` (proceeds 312,375c), then `barn_fire` + claim -> `OK 45000`. Nothing cancels the policy on sale, and no claim path re-checks `hasInsuredAsset`.

**M - the indemnity is not reconciled to the recorded damage.**
A machine fire writes down at most 35 condition points (`machinery.ts#MACHINE_FIRE_LOSS_BY_SEVERITY` = 15/25/35), while the event branch can pay ~90% of the asset's value for the same fire and the incident branch can pay up to the asset value. The asset stays owned, so the cash indemnity is additive to a largely intact asset. The same asymmetry exists for structures (`applyStructureConditionWrite`, 25 points).

**M - the same loss can be claimed twice through two references.**
An event that auto-opens an incident (`events.ts` 1108-1140) leaves both an event id and an incident id. The settled key is per reference, so claiming once with `eventId` and once with `incidentId` in the same year pays twice for one loss (different keys, both evidence paths valid). The incident branch ignores the incident's own `eventId`, so it cannot detect the overlap.

**M - no premium-paid or coverage-start gate.**
`claim_non_crop_loss` never checks `noncrop_premium_paid:<id>:<year>` or an enrollment day. The seed-1 probe claimed on the opening day, before any premium existed. `policyActive` only knows day-of-year and lapse markers, not whether the policy was ever purchased/paid.

**M - the `asset` fallback is a latent free indemnity.**
`deriveNonCropLossCents` returns `{lossCents: min(assetValue, sumInsured), source: 'asset'}` for mere ownership (687-692). Today's two public callers gate it, but the exported helper and `resolveNonCropLoss` say `ok: true` for it - any future caller that forgets `nonCropObservedLoss` pays the full value.

## Fixed-seed evidence (seed 1, opening state, no ticks)

| Probe | Result |
|---|---|
| enroll on `utility_tractor_75` (2,769,231c) | `OK`, rate 0.02, required 2,215,385c |
| `open_incident {kind:'barn_fire'}` | `OK`, `INC-0-1-816000`, lossPerDay 45,000c, no cash cost |
| claim on that incident | `OK`, payout **45,000c**, loss 45,000c, `lossSource:'incident'`, cash +45,000c |
| replay the same claim | `ALREADY_FILED`, settled key `noncrop_claim_settled:utility_tractor_75:INC-0-1-816000:0` |
| same incident on a second tractor policy | `OK`, another **45,000c** |
| `sell_machine` then claim | `OK`, **45,000c** after the machine is gone |
| bare ownership claim | `NO_LOSS_RECORD`, no cash |

## Fixes

- Tie incident evidence to the asset: require the incident's `eventId`/target or its damage record to name the policy's asset, and price the loss from the actual write-down (`machineFireLossPct`, condition delta, resale delta), not `lossPerDay * days`.
- Add a global per-incident (and per-event) settlement key, e.g. `noncrop_loss_settled:<incidentId>:<year>` in `programsState.funds`, checked in addition to the per-policy key.
- Cancel or refuse the policy when its asset is sold; require `hasInsuredAsset(state, policyId)` in `claim_non_crop_loss` and `deriveNonCropLossCents`.
- Require the current year's premium marker before a claim, or accrue the unpaid premium at claim time.
- Delete the `asset` fallback from `deriveNonCropLossCents` (or mark it non-payable by type) so no caller can pay it.
