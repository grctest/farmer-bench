# Stage 8 — Evidence and settlement

## Question

Does threshold-driven treatment change yield and cash, not just a notice?

## Intended contract

`lat.md/precision-agronomy.md#Vertebrate pests:59-71`: controls and hidden pressure feed damage/yield and cash.

## Evidence

- **Source-verified:** damage is applied in `wildlife.ts#wildlifeFieldFactor:430-462` from hidden pressure with `economicThresholdPressure` floor and `wildlifeDamageRemainingForSpecies:357-378` (control efficacy). Cash/ledger effects are in `installWildlifeControl:619-650`.
- **Runtime-probed:** install control produced a real `WC-001` record, one ledger posting path and cash `-208,000`; `controlEfficacy('WC-001')=0.78`. In the day-102 dispatcher probe, `wildlifeFieldFactor` was `1` with no seam, with a scout-only seam and with the control — because hidden pressure/vulnerability did not exceed the floor at that field/day; this is an **unobserved effect in this probe**, not proof the mechanic is dead (source shows the path).
- **Source-verified non-finding:** `claimPayoutCents` and `settleEnergyContracts` comparators are live in `tools/registry/insurance.ts:795,1106` and `tools/registry/diversification.ts:224` (checked for the at-most-once audit sibling).

## Verdict

**Cash settlement works; yield effect is source-verified but not observed in my probe.** Findings F1 (threshold advisory) and F3 (probe reachability) in [findings-and-fixes.md](findings-and-fixes.md).
