# Neighbour orchard audit (Orchard Ridge)

Entity: `neighbour-orchard` ("Orchard Ridge", kind `farm`, 45 acres of pumpkin, 1.2 km east,
`sensitive_crop: true`, standing 50).

## Overall verdict: Partially functional

- Technical support: the catalog record, discovery, bounded standing, drift exposure and
  persistence are real. Two seams are weaker than advertised: neighbour pricing reads the neighbour
  standing directly rather than the reputation-graph helpers the design names, and
  `get_drift_risk` lets caller wind values override weather despite calling them advisory.
- Economic viability: **Not verifiable from source alone.** Standing shifts trade terms by a small
  multiplier (`communityStandingMultiplier` 0.95..1.05); no fixed-seed run was executed.

## Documents

- [stage-01-identity-discovery-standing.md](./stage-01-identity-discovery-standing.md) - stages 1-3.
- [stage-02-spatial-reputation-observation.md](./stage-02-spatial-reputation-observation.md) - stages 4-6.
- [stage-03-failure-invariants.md](./stage-03-failure-invariants.md) - stages 7-8.
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Enhancement pass

Verdict unchanged: **Partially functional**. Counts across the 4 original findings: confirmed 3,
corrected 0, invalidated 1 (ORC-L1), new 1 (NEW-01). Details in
[findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary) and
[verification.md](./verification.md#enhancement-pass).
