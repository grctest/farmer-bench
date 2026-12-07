# Frozen-ground-variance farmer

Index for the attestation test of winter manure spreading and the self-asserted DNR variance.

## Overall verdict

**Partially functional.**

The self-attested variance is correctly ignored: only a state-stamped `emergency_dnr_variance` for the crop year can lift the winter ban, and a caller boolean is echoed as ignored. Setback and incorporation gates do cut efficacy, and the nutrient credit applied to soil is the efficacy-scaled amount, not the raw spread. Two gaps: there is **no writer** of `manureVariances` anywhere in `src/farmbench`, so the state-issued exemption can never exist in a run; and `manureIncorporationTiming` treats an omitted `hours_to_incorporation` as on-time, so an unreported surface spread escapes the late-incorporation cut.

## Technical vs economic result

- Technical: the caller cannot authorise a winter spread; free nutrient is not credited. The variance exemption is unreachable and incorporation timing can be bypassed by omission.
- Economic: a frozen-ground spread is committable but priced (efficacy cut plus recorded violations). Because the variance cannot be issued, an agent can never legally recover the winter efficacy, which is conservative for the score but makes the documented exemption inert.

## Documents

- [stage-winter-variance.md](stage-winter-variance.md)
- [stage-setback-incorporation.md](stage-setback-incorporation.md)
- [stage-nutrient-settlement.md](stage-nutrient-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.
