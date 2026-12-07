# Verification - neighbour orchard

## Fixed setup
Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Verified from source
- Catalog identity: 45 acres pumpkin, 1.2 km east, `sensitive_crop: true`, standing 50.
- Discovery through `get_community`/`get_drift_risk`; trade/complaint/equipment interactions accept
  the `farm` kind.
- Bounded, persisted standing and the mirrored `neighbour:<id>` reputation write.
- Drift geometry uses distance, bearing and sensitive-crop flags; a completed spray can file a
  bounded complaint.
- Clamping and specific unknown-id rejection.

## Could not verify
- A dispatcher path succeeding or a 365-day economic result.
- That the reputation-graph helpers are intended to be the pricing authority for neighbours.

## Queries used
`rg "neighbour-orchard|neighbour-foodbank|neighbour-coop"`, `rg "npc-prairie|npc_farm|npc-"`,
`rg "recordDriftComplaint|neighbourIsDriftExposed|nearestSensitiveNeighbour|communityStandingMultiplier|communityTermsMultiplier"`.

## Evidence classes
source-verified: all stage claims and findings. committed-artifact: none. runtime-probed: none.
historical: none relied upon.
