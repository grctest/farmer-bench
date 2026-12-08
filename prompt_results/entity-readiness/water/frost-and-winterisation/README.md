# Frost protection, winterisation and burst pipe - entity readiness

Entity: the cold-season irrigation hazard chain - `frostPlantingOutcome`/`frostPlantingGate`,
priced frost lift (`frostProtectionOutcome`), winterisation deadline (`WINTERISATION_DEADLINE_DAY = 280`),
the Night burst (`burstPipeOutcome`), the `PIPE_BURST_ACTIVE` irrigation gate, the
65,000 c repair and 21-day out-of-service window, and the alert/recovery path.

## Overall verdict: **Partially functional**

The hazard cycle is real persisted state and is mostly wired end to end. The core
Night burst write, cost posting, repair tool and irrigation gate all read one shared
authority (source-verified). Gaps are in caller-controlled frost-protection inputs and
one dead field-level delegate, not in the burst money path.

- **Technical support:** the burst gate, repair and cost-once marker work from one
  cost authority; winterisation stands the burst check down; frost guard reaches the
  agronomy frost-kill factor. Weak points: frost-arm crop label is caller-supplied and
  unvalidated (`FW-03`), `frostHarvestGateForField` has no live caller (`FW-01`), the
  agronomy previous-night guard comparison bypasses the canonical predicate (`FW-02`).
- **Economic result:** the asymmetric pricing holds (winterise 6,000 c < burst 65,000 c;
  frost night 18,000 c caps survival at 0.85/0.70). No money mint found in the burst
  path; repair is cost-once via `burstCostPosted`. Economics are not re-probed
  (no runtime run authorized).

## Files
- [stage-01-03-identity-rights-gates.md](stage-01-03-identity-rights-gates.md) - identity/hazard state, right acquisition & cost, feasibility gates
- [stage-04-06-source-volume-yield.md](stage-04-06-source-volume-yield.md) - source selection, volume/energy/stage weights, yield & uniformity
- [stage-07-frost-winterisation-burst.md](stage-07-frost-winterisation-burst.md) - the core frost/winterisation/burst loop
- [stage-08-10-setbacks-drainage-observation.md](stage-08-10-setbacks-drainage-observation.md) - setbacks, drainage interaction, observation/alerts
- [stage-11-12-ledger-profit-repeatability.md](stage-11-12-ledger-profit-repeatability.md) - ledger/NAV settlement, profit & repeatability
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with fixes and regression scenarios
- [verification.md](verification.md) - evidence, commands, fixed seed/ruleset/scenario/horizon

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime behaviour **not re-probed**.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**.
Re-derived at the cited symbols: 4 findings confirmed (FW-02, FW-01, WF-01, FW-04),
1 corrected (FW-03 Medium -> Low: `manage_water_ops action=frost` validates the field's
real crop and forecast at `tools/registry/water-operations.ts:129-142`; the lenient
`cropId === undefined` default remains only for direct engine callers/legacy arms),
0 invalidated, 0 new. Counts: confirmed/corrected/invalidated/new = 4/1/0/0.
