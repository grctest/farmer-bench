# Reputation-as-collateral farmer audit

Narrow strategy: deliberately build counterparty reputation to earn better elevator terms, lower professional fees and fewer buyer-standing blocks across one season.

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current ruleset**
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially
functional - unchanged; the enhancement pass confirmed both findings and added one Medium finding.)

Technical result: the counterparty reputation graph is live and state-backed. Elevator/buyer pricing, buyer suspension, regulator compliance weighting, input-supplier pricing, processor standing, landlord standing and the vet procedure fee all read persisted state. Two gaps remain: nutritionist/agronomist standing is published but does not reduce their consultation fees, and a contract-default appeal is unconditionally granted and clears a persisted default plus reputation points.

Economic result: **not verifiable from source alone.** The published price multiplier spans only 0.95..1.05 and terms span 0.9..1.1, so the strategy's edge is bounded and no fixed-seed 365-day run was probed. Generic reference profitability is not evidence for this persona.

## Index

- [stage-1-score-authority.md](stage-1-score-authority.md)
- [stage-2-elevator-terms.md](stage-2-elevator-terms.md)
- [stage-3-service-fees.md](stage-3-service-fees.md)
- [stage-4-buyer-block.md](stage-4-buyer-block.md)
- [stage-5-default-memory.md](stage-5-default-memory.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes

Claims below are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime-probed claim is made. Source arithmetic can prove an impossibility; it cannot prove a dispatcher path succeeds.

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **2 confirmed, 0 corrected,
0 invalidated, 1 new** (Medium). The original verdict is unchanged. See
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
