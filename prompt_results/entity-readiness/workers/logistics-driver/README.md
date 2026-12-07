# Logistics driver audit

Entity: role string `logistics` ("Logistics driver"). Hired worker, kept strictly distinct from
CONTRACTOR hauling services. Output of a source-first audit of `/workspace/farmer-bench`; no source,
test, catalog, config or `lat.md/` file was modified.

## Overall verdict

**Partially functional.**

- **Technical result:** The `logistics` role exists and hires from its own `1700-3000` c/hr band;
  the haul path enforces the 25-short-ton payload, 80,000 lb GVW, Feb-Apr frost axle limit, CDL or
  farm-exemption gate, elevator queue and a 5 L fuel reserve. Two material defects: the `logistics`
  role is not the operator authority for hauling (the real gate is the `machine_operator`
  specialty), and both haul weight gates price every crop at 56 lb/bu, understating soybean loads
  and letting an overweight soybean haul pass.
- **Economic result:** **Not verifiable** here. Freight, queue idle, fuel and wage paths are
  source-verified, but no fixed-seed season was run. Hired-haul economics are not the CONTRACTOR
  economics and neither is established by the scripted reference.

## Evidence setup

Seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days.
Runtime **not re-probed**.

## Files

- [stage-1-identity-and-qualification.md](stage-1-identity-and-qualification.md) - stages 1-3.
- [stage-2-scheduling-and-authority.md](stage-2-scheduling-and-authority.md) - stages 4-6.
- [stage-3-safety-and-performance.md](stage-3-safety-and-performance.md) - stages 7-8.
- [stage-4-effectiveness-and-economics.md](stage-4-effectiveness-and-economics.md) - stages 9-12.
- [findings-and-fixes.md](findings-and-fixes.md).
- [verification.md](verification.md).
