# Findings and fixes

All findings are **source-verified**; no runtime probe was run.

## INS-03 - High - A free incident is accepted as claim evidence for any insured asset

- **Where:** `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents:641-667`
  (incident leg); `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss`
  (`incidentId` argument); `src/farmbench/engine/emergency-response.ts#openIncident`
  (no cost, no hazard required).
- **What:** `claim_non_crop_loss` accepts any persisted incident id. The derived
  loss is `playbook.lossPerDay x elapsedDays` capped by the insured asset value
  and sum insured, with no check that the incident kind relates to the insured
  asset or that the asset actually took damage. `open_incident` is free and
  needs no event, so an agent can open a high-loss playbook (barn_fire =
  45,000c/day), wait a day, and collect a coinsurance payout against a barn,
  machine or equipment policy. The settled key is per policy/reference/year, so
  up to `MAX_INCIDENTS` claims per year are possible.
- **Fix:** in `deriveNonCropLossCents`, require the incident kind to match the
  policy asset class, and derive the loss from persisted asset damage
  (structure/machine condition loss recorded by the incident) rather than the
  playbook daily rate. Exact symbols: `deriveNonCropLossCents`,
  `claim_non_crop_loss`.
- **Positive regression:** `claim_non_crop_loss` with a `chemical_spill`
  incident against a barn policy returns `NO_LOSS_RECORD` (or the real recorded
  damage only).
- **Negative regression:** a real fire event that damaged the insured machine
  still claims through the event leg with the documented loss.

## INS-02 - Medium - `underwriterInspection` has no caller

- **Where:** `src/farmbench/engine/non-crop-insurance.ts#underwriterInspection`,
  `#inspectNonCropPolicy`, `#nonCropInspectionKey`; no reference in
  `insuranceToolEntries` or Night.
- **What:** the annual inspection (premium uplift, exclusions, renewal refusal
  on missing records) is dead code. An agent can never be inspected, and the
  advertised `NEGLIGENT_MAINTENANCE` / `RECORDS_INADEQUATE` consequences never
  occur.
- **Fix:** add an `inspect_non_crop_policy` action (or a Night pass at renewal)
  that calls `inspectNonCropPolicy` and persists the outcome on the policy's
  renewal premium and exclusions.
- **Positive regression:** a policy on a machine at 40% condition returns a
  10% uplift and `NEGLIGENT_MAINTENANCE`; missing records refuse renewal.
- **Negative regression:** a well-kept asset with records present returns no
  uplift and no exclusions.

## INS-04 - Medium - Re-enrolment restores coverage without collecting the missed premium

- **Where:** `src/farmbench/tools/registry/insurance.ts:1405-1440`
  (`renew_non_crop_policy`), `src/farmbench/engine/non-crop-insurance.ts#settleDueNonCropPremiums:813`
  (billing only on the renewal day).
- **What:** after a lapse, `renew_non_crop_policy` appends a re-enrol marker and
  claims respond again, but the premium for the year was never posted and is
  never retried because the renewal day has passed. Coverage is effectively free
  for the rest of the year.
- **Fix:** on re-enrol, post the pro-rated or full due premium (or refuse
  re-enrolment until the premium is paid) and stamp the annual paid marker.
- **Positive regression:** re-enrolling after a lapse posts the owed premium
  once and only then makes a later claim respond.
- **Negative regression:** a policy that never lapsed is not charged twice.

## Resolved since the prior audit

- **INS-01** - the claim handler now derives the notice clock from the persisted
  incident/event day (`nonCropObservedLoss`) and echoes a caller `lossDay` in
  `ignoredArgs`; `observed.noticeMet` gates the payout
  (`src/farmbench/tools/registry/insurance.ts:125-173,1535,1570`).
- `indemnityCentsFromPolicy` has a live Night caller in
  `src/farmbench/engine/finance/insurance-night.ts:268`.
