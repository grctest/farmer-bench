# Verification

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Verified (source-verified)

- `driftComplaintRisk` is geometry-derived and gates `spray_field`; the Night drift path reuses it.
- `recordNeighbourComplaint` persists a bounded standing debit and complaint count; Night kinds come from real nuisance state.
- `neighbourSaleBlock` receives the actual lot at all three call sites, including `deliver_to_coop`.
- `resolveDonationLot` + `commitDonation` retire a lot once via transfer ids and award bounded standing without minting cash; donated points are neutralized in NAV.
- Standing persists across the year boundary.

## Not verified

- Runtime complaint frequency and exact standing values for seed 42 (no dispatcher probe).
- The end-to-end multi-season recovery curve - source shows persistence but it was not run.

## rg queries used

- `neighbourSaleBlock|deliver_to_coop|resolveDonationLot` in `src/farmbench`
- `recordDriftComplaint|driftComplaintRisk|sprayDriftDecision|waterSetbackGate` in `src/farmbench`

## Evidence summary

Source-verified: one Low finding; the prior High NSC-01 is resolved. No runtime-probed claims.

## Verdict

Fully functional - all five stages have live callers, persisted state and real economic consequences; the Low lot-selection edge does not break the loop.

## Enhancement pass

Re-verified against current source (seed 42, current ruleset, "standard diversified farm", 365 days; **runtime not re-probed**):

- Risk: `driftComplaintRisk` `community.ts:743-782`, `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` `:784`, `sprayDriftDecision` `:787`; spray gate `field-work.ts:374-395`; Night filing `crop-interventions.ts:395-421`.
- Complaint: `recordNeighbourComplaint` `community.ts:625-642`; `complaintStandingDelta` `:192-199`; `complaintStandingDelta` clamp band `:174-175`.
- Sale block: `neighbourSaleBlock` `community.ts:388-462` with the lot passed at all three call sites (`tools/registry/community.ts:572,973,1426`). NSC-01 remains resolved.
- Donation: `resolveDonationLot` `community.ts:307-326`; handler `tools/registry/community.ts:1379-1453`; transfer id `community.ts:266-272`; preconditions `tools/registry/community.ts:262-326`; `commitDonation` `:335-384`; NAV neutralization `engine/scoring.ts:424-447`.
- Recovery: `applySecurityAlarmInvestigationEffect` `community.ts:1156-1167`; standing persists on `NeighbourState`.

What could not be re-verified: complaint frequency, exact standing values for seed 42 and the multi-season recovery curve - no dispatcher probe.

Queries used (grep/read only): `neighbourSaleBlock|deliver_to_coop|resolveDonationLot`; `driftComplaintRisk|sprayDriftDecision|recordDriftComplaint`; `pricedStandingPoints|NEUTRAL_STANDING_POINTS`.

Evidence classes: all source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical used as proof.
