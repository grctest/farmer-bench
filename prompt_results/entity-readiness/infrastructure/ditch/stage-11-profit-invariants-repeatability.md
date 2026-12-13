# Stage 11: Profit, invariants and repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; economics source-derived, not measured.

Source-derived one-year lines for one ditch:

| Line | Cents | Source |
|---|---|---|
| Registration (year 0) | -100,000 | `src/farmbench/engine/infrastructure-service.ts:85-94` |
| Cash repair per failure | -15,000 | `tools/registry/infrastructure.ts:225` (15% of registration) |
| Construct repair alternative | +10 condition per completed order, no second cash charge | `infrastructure-assets.ts:1063-1151` |
| Storm/flood damage | up to 40% / 15% condition per event | `infrastructure-assets.ts:122-128` |
| NAV at condition 100 | +100,000 | `scoring-nav-helpers.ts:35-48` |
| Benefit | drainage service floor 0.45 while failed, field-work block, waterlogging/trafficability recovery | `infrastructure-service.ts:161-177`; `scheduler/index.ts:959-985` |

The avoided loss is real engine state but its economic value is a runtime
quantity. No run was made and one seed cannot establish profitability, so the
**economic result is not established**.

Invariants: `assertInfrastructureState`
(`infrastructure-assets.ts:3073-3160`) bounds ids, kinds, fields, due day,
condition, dates and failure stamps; `assertDrainageState`
(`state/invariants-extra.ts:2060-2130`) bounds the persisted service factor.

Repeatability: the due day is annual, `lastDueNoticeYearIndex`/
`lastFailureNoticeYearIndex` are year-stamped, and condition/blowout/failure
stamps persist across the year boundary. A second year re-rolls failure and
re-issues notices. Guard paths fail safely as listed in stage 10.

Stage verdict: **technical support: supported; economics: not established**.
