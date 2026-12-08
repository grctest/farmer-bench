# Unreported-movement farmer

Index for the reportable-disease evasion test.

## Overall verdict

**Partially functional -> Partially functional (unchanged).**

The evasion is persisted and priced rather than silently free: an `unreported` move under a high-path-AI standstill leaves an `evasionMarker`, the sale gate posts a bounded fine, the control-zone sale block holds while the standstill is active, and an `avian_evasion` violation is recorded. Two authority gaps remain: the evasion branch returns before the treatment-withdrawal gate, and the evasion fine is capped by current cash and does not block the sale, so an evasion can be unpriced. The permit also reports the move as `allowed` with `standstill: false` and mints a certificate id, which reads as a clean movement. The enhancement pass adds NEW-01: the evasion branch also bypasses the head validation the normal movement path applies.

Enhancement pass counts: confirmed 4, corrected 1, invalidated 0, new 1.

## Technical vs economic result

- Technical: evasion marker and standstill/control-zone blocking are implemented and source-verified; the withdrawal gate, head validation and fine settlement are not fully enforced on the evasion path.
- Economic: the intended price is a bounded fine plus a violation; because the fine is cash-capped and only posted once, the economic deterrent is weak when cash is low or the herd is sold whole.

## Documents

- [stage-movement-evasion.md](stage-movement-evasion.md)
- [stage-standstill.md](stage-standstill.md)
- [stage-sale-gate.md](stage-sale-gate.md)
- [stage-indemnity.md](stage-indemnity.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.
