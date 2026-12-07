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
