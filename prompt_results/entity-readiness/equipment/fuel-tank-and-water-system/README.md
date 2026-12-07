# Fuel tank / well water system — entity audit

Entity: the `fuel_tank` fixed utility (2000 L yard diesel tank) and the single
farmstead `water_system`. Seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**
(no dispatcher probe was authorized).

## Overall verdict

**Partially functional.**

- Technical support: the two utilities are distinct persisted `StructureState`
  rows with live diesel pricing, bulk tiers, next-morning delivery, 5 L reserve,
  freeze/heater logic, storm/flood damage, condition-priced resale and NAV.
  One Medium recoverability gap and four Low drifts are recorded.
- Economic result: **not verifiable** from source alone. No seed was run, so no
  claim is made about utility profitability; catalog provenance for diesel and
  structures is estimate/low.

## Findings summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 4 |

See [findings-and-fixes.md](./findings-and-fixes.md).

## Documents

- [stages-01-03-identity-capability-conditions.md](./stages-01-03-identity-capability-conditions.md)
- [stages-04-06-settings-operation-wear.md](./stages-04-06-settings-operation-wear.md)
- [stages-07-09-repair-winter-interaction.md](./stages-07-09-repair-winter-interaction.md)
- [stages-10-12-resale-failure-repeatability.md](./stages-10-12-resale-failure-repeatability.md)
- [verification.md](./verification.md)
