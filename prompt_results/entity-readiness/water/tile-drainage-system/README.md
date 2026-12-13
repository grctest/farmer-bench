# Tile drainage system - entity readiness

Entity: one field's tile drainage system (`DEFAULT_TILE_SYSTEM`: 15 m spacing,
1.1 m depth, 12 mm/day coefficient, 95,000 c/acre) - install, daily drainage,
waterlogging relief, trafficability gain, condition decay, blowout/blocked
outlet, storm blowout, 8%-of-install repair, annual maintenance and NAV.

## Overall verdict: **Partially functional**

Technical support: the tile grid is real persisted state, installs and charges
once, drains the same soil water the irrigation writes, decays annually, is
maintained at Night, blows out under seeded storm risk and repairs at a
source-derived 8% cost. Gaps: the installed capital never enters NAV, one
persisted stamp has no reader, and the winterisation alert fires on dryland.

Economic result: **not established** - costs are source-derived, the
waterlogging/trafficability benefit is real but unmeasured, and no runtime run
was made.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime **not re-probed**.

## Files
- `stage-01-identity-field-state.md` ... `stage-12-profit-invariants-repeatability.md` - one document per prompt stage
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings

| # | Finding | Severity |
|---|---|---|
| TD-01 | Installed tile capital (95,000 c/acre + repairs) never enters NAV | Medium |
| TD-02 | Winterisation overdue alert/observation count includes fields with no irrigation system | Medium |
| TD-03 | `lastTileInspectionDay`/`lastTileInspectionYear` have a writer but no reader and no inspection action | Low |
| TD-04 | Annual drainage maintenance posts with no cash check or uncovered-obligation path | Low |
| TD-05 | `install_tile` exposes design arguments it ignores while the engine supports a design band | Low |

Counts: **0 Critical · 0 High · 2 Medium · 3 Low**.
