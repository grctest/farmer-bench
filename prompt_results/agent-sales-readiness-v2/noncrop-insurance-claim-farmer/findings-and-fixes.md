# Findings and fixes - non-crop insurance claim

Severity counts: **High 0 / Medium 2 / Low 2**. Source-verified from the current tree; no
dispatcher probe was run (`--seed 1` intended, not executed), so no runtime ledger delta is
claimed.

Defect classes ranked separately: mint defect, inert gate, dead/missing driver,
notice-only gate, silent default, caller-supplied authority.

---

## F68-01 - Medium - Evidence not bound to the insured asset: any incident backs any policy

`deriveNonCropLossCents` (`src/farmbench/engine/non-crop-insurance.ts:642-667`) accepts an
`incidentId` and prices the loss from the incident's playbook, but never checks that the
incident concerns the policy's asset. `IncidentState`
(`src/farmbench/engine/emergency-response.ts:306-322`) carries no asset, machine or
premises id, so there is nothing to check. The event branch does require
`candidate.targetMachineId === policy.policyId` (`non-crop-insurance.ts:669-677`), so the
two evidence sources are inconsistent. The tool description promises the loss is backed
by a record "on the insured asset"
(`src/farmbench/tools/registry/insurance.ts:1451`).

Live-caller chain: `claim_non_crop_loss` (`insurance.ts:1446-1685`) ->
`resolveNonCropLoss` -> `deriveNonCropLossCents` -> `nonCropObservedLoss` ->
`claimPayoutCents`.

Fix: add an affected-asset/premises id to `IncidentState` at creation and require it to
match the policy's insured asset; refuse otherwise with a named code.

---

## F68-02 - Medium - Duplicate claim: one loss pays twice via incident and event keys

The settled marker is `noncrop_settled_claim:<policyId>:<reference>:<year>`
(`non-crop-insurance.ts:378-384`) and the claim tool checks only that key
(`insurance.ts:1551-1568`). `resolveNonCropLoss` accepts either an `incidentId` or an
`eventId`, and an incident can carry the linked `eventId`
(`emergency-response.ts:318`). Claiming the same loss first as an incident and then as its
event produces two different references and two payouts in the same year.

Fix: key the marker on `(policyId, asset, loss year)` or persist the incident/event pair,
and refuse a second claim that resolves to an already-settled loss.

---

## F68-03 - Low - Latent mint: the `asset`-source loss helper pays full value with no damage record

`deriveNonCropLossCents` falls back to `source: 'asset'` with
`min(asset.valueCents, sumInsured)` when neither an incident nor an event is named
(`non-crop-insurance.ts:693-699`). Both current call sites refuse it because
`nonCropObservedLoss` returns null for that source (`insurance.ts:134-173`), but the
helper is exported and returns a payable figure. Any future caller that consumes
`resolveNonCropLoss` without the observed-loss gate mints the asset value.

Fix: remove the `asset` fallback from loss derivation, or return `NO_LOSS_RECORD`
directly from `resolveNonCropLoss`.

---

## F68-04 - Low - Coinsurance measured against resale value, not replacement cost

`insuredAssetValueCents` uses a machine's `fullConditionValueCents ?? resaleValueCents`
or a structure's `resaleValueCents` (`non-crop-insurance.ts:574-603`), and
`nonCropRequiredCents` multiplies it by `COINSURANCE_REQUIRED_PCT` (:613-629). The 80%
coinsurance requirement is therefore measured against a resale/book value that is below
the cost to replace the bin, so under-insurance is penalised less than the published
intent ("carried at ~80%", :59-60).

Fix: use a published replacement-cost basis for the coinsurance denominator.

---

## What already works (not findings)

- Policy encode/decode round-trip with fail-closed parsing
  (`non-crop-insurance.ts:415-496`).
- 80% coinsurance share applied to the loss before the deductible
  (`non-crop-insurance.ts:35-97, :120-151`).
- 30-day notice window from the recorded loss day, caller attestation ignored
  (`non-crop-insurance.ts:100-117`; `insurance.ts:134-173, :1464-1519`).
- Event recovery bounded by the priced magnitude and the insured asset
  (`events-breadth.ts:56-74, :128-149`; `non-crop-insurance.ts:668-692`).
- One posting per reference per year with a premium uplift, and a Night premium/lapse
  driver (`insurance.ts:1612-1660`; `finance/lending-night.ts:117`).
