# Stage 11: Profit, invariants and repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; economics source-derived, not measured.

| Line | Cents | Source |
|---|---|---|
| Registration | -100,000 | `src/farmbench/engine/infrastructure-service.ts:85-94` |
| Cash repair | -15,000 per failure | `tools/registry/infrastructure.ts:225` |
| Construct repair | +10 condition per completed order, no second cash charge | `infrastructure-assets.ts:1063-1151` |
| Storm/flood damage | up to 40% / 15% condition per event | `infrastructure-assets.ts:122-128` |
| NAV at 100 condition | +100,000 | `scoring-nav-helpers.ts:35-48` |
| Theft exposure | up to +35% lost value per failed fence in the deterrence product (capped 2x overall) | `src/farmbench/engine/farm-security.ts:76-95` |
| Grazing access | pasture assignment refused while failed | `src/farmbench/engine/housing.ts:588-603` |

The prevented theft/grazing loss is real state but its value is a runtime
quantity; no run was made, so the **economic result is not established**.

Invariants: `assertInfrastructureState` (`infrastructure-assets.ts:3073-3160`).

Repeatability: annual due day, year-stamped notices, persistent condition and
failure stamps; a second year re-rolls. Guard paths fail safely. Stage verdict:
**technical support: supported; economics: not established**.
