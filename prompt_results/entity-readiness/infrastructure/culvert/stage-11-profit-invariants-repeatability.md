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
| Benefit | 0.55 drainage floor while failed, field-work block, waterlogging/trafficability recovery | `infrastructure-service.ts:161-177`; `scheduler/index.ts:959-985` |

Benefit value is a runtime quantity; no run was made, so the **economic result
is not established**.

Invariants: `assertInfrastructureState` (`infrastructure-assets.ts:3073-3160`)
and `assertDrainageState` (`state/invariants-extra.ts:2060-2130`).

Repeatability: annual due day, year-stamped notices, persistent condition and
failure stamps; a second year re-rolls and re-notices. Guard paths fail safely.
Stage verdict: **technical support: supported; economics: not established**.
