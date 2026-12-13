# Frost protection, winterisation and burst pipe - entity readiness

Entity: the cold-season irrigation hazard chain - `frostPlantingGate`, the priced
frost lift (`frostProtectionOutcome`), the day-280 winterisation deadline, the
seeded Night burst (`burstPipeOutcome`), the `PIPE_BURST_ACTIVE` irrigation gate,
the 65,000 c repair and 21-day out-of-service window, and the alert/recovery path.

## Overall verdict: **Partially functional**

The core burst money path is real, dated, gated state and is wired end to end:
one shared burst gate for feasibility and settlement, one Night stamp writer, a
once-keyed repair bill, and a repair tool that cannot double-charge
(source-verified). The weaknesses are in the surrounding hazard observability and
one guard-quality interaction, not in the burst cash path.

- **Technical support:** supported for the burst cycle and the winterisation
  close-out; partial for frost-guard quality and for hazard alerts.
- **Economic result:** source-derived asymmetry holds (winterise 6,000 c vs. burst
  65,000 c; frost night 18,000 c caps survival at 0.85/0.70). No money mint was
  found. Realized season economics are **not established** - no runtime run was
  made, and one seed cannot establish entity profitability.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behaviour **not re-probed**.

## Files
- [stage-01-03-identity-rights-gates.md](stage-01-03-identity-rights-gates.md) - identity/hazard state, right acquisition & cost, feasibility gates
- [stage-04-06-source-volume-yield.md](stage-04-06-source-volume-yield.md) - source selection, volume/energy/stage weights, yield & uniformity
- [stage-07-frost-winterisation-burst.md](stage-07-frost-winterisation-burst.md) - the core frost/winterisation/burst loop
- [stage-08-10-setbacks-drainage-observation.md](stage-08-10-setbacks-drainage-observation.md) - setbacks, drainage interaction, observation/alerts
- [stage-11-12-ledger-profit-repeatability.md](stage-11-12-ledger-profit-repeatability.md) - ledger/NAV settlement, profit & repeatability
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with fixes and regression scenarios
- [verification.md](verification.md) - evidence classes, commands, limits

## Fresh-run summary

| # | Finding | Severity |
|---|---|---|
| FW-01 | Winterisation overdue alert and observation `dueCount` fire on dryland fields with no irrigation system | Medium |
| FW-02 | Frost-guard survival factor multiplies thermal quality on nights that never froze | Low |
| FW-03 | Agronomy and zone passes inline the previous-night guard comparison instead of `frostGuardActiveOn` | Low |
| FW-04 | Frost-arm ids collide for two arms on one field/day with different target days | Low |
| FW-05 | `frostHarvestGateForField` has no live caller | Low |
| FW-06 | `BURST_PIPE` notice claims the repair was posted and names no enabling tool; no burst alert | Low |
| FW-07 | `manage_water_ops action=frost` on an unknown field returns `CROP_NOT_FROST_TENDER` | Low |
| FW-08 | Order-time expired right reports `NO_WATER_RIGHT`, not `WATER_RIGHT_EXPIRED` | Low |
| FW-09 | Winterisation fee posts at booking; a cancelled queued order keeps the fee without the stamp | Low |
| WF-01 | `buy_water_right` accepts then ignores `acres` (carry-over, re-verified) | Low |

Counts: **0 Critical · 0 High · 1 Medium · 9 Low**.
