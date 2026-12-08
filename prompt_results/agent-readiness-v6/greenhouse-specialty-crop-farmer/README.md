# Greenhouse / protected high-value crop farmer — audit index

Persona: a protected-cultivation specialist (greenhouse/nursery, postharvest line, direct/specialty sales).

**Overall verdict: Partially functional.** (Enhanced: Partially functional -> Partially functional, unchanged. Enhancement pass: confirmed 3, corrected 0, invalidated 0, new 1.)
- Technical support: Partially functional — greenhouse climate, protected structures, transplants,
  postharvest and market-channel surfaces are registered and wired to real engine mutations; one
  dead Night guard was found.
- Economic result: **Not verifiable** — no fixed-seed protected-cultivation margin; structure/line
  capital and nightly energy repayment are unproven.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**.

## Documents
- [stage-orientation.md](stage-orientation.md)
- [stage-capital-setup.md](stage-capital-setup.md)
- [stage-transplants.md](stage-transplants.md)
- [stage-planting-and-tending.md](stage-planting-and-tending.md)
- [stage-harvest-and-postharvest.md](stage-harvest-and-postharvest.md)
- [stage-sale-and-profit.md](stage-sale-and-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md) - 0 Critical, 1 High, 0 Medium, 3 Low after the enhancement pass
- [verification.md](verification.md)

Enhancement pass (source re-verification, runtime not re-probed): GRH-01 kept as High but needs-runtime; GRH-L1 and GRH-L2 confirmed at their cited lines; NEW-01 (Low) added for nightly energy silently skipped when cash is short.
