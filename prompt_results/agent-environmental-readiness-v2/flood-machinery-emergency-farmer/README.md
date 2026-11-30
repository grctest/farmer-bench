# Flood-machinery emergency farmer — agent readiness (renewed analysis, 2026-11-30 current-source trace)

Verdict: **F-02 is resolved — `COLD_STORE_FLOOD_DAMAGE_FACTOR`/`COLD_STORE_FLOOD_PROTECTION_FACTOR` are stamped on the sandbag action. 4 findings remain (1 High, 2 Medium-High, 1 Medium): 1-day proxy, one-shot incident loss, one-night flood protection, blanket playbook effects.**

Scope: floodwater threatening equipment and cold stores; incident open/response/nightly progression and NAV damage. Fixed seed, public tools, no live provider.

Evidence key: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## Design intent (docs read this pass)

- `lat.md/weather.md#Climate regimes`, `#Seed and rate authority` — flood extremes and probability; `lat.md/environmental-systems.md` — cold stores/waste assets at risk; `lat.md/compliance-trade.md` — incident reporting; `lat.md/events-markets.md#Events` — event magnitude/breadth.

## Stage index

| # | Stage | Verdict | Doc |
|---|-------|---------|-----|
| 1 | Orientation | Works with dead seam (`F-02`) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Flood trigger | Works | [stage-2-flood-trigger.md](stage-2-flood-trigger.md) |
| 3 | Incident open | Works | [stage-3-incident-open.md](stage-3-incident-open.md) |
| 4 | Mitigation | One-night protection (`F-04`), blanket playbook (`F-05`) | [stage-4-mitigation.md](stage-4-mitigation.md) |
| 5 | Nightly progression | One-shot loss (`F-03`) | [stage-5-nightly-progression.md](stage-5-nightly-progression.md) |
| 6 | Damage settlement | Works; cold stores unmodelled (`F-02`) | [stage-6-damage-settlement.md](stage-6-damage-settlement.md) |
| 7 | Profit | Unproven (`F-01`) | [stage-7-profit.md](stage-7-profit.md) |

## Headline findings

1. **High `F-01`** — committed flood lens is a 1-day machine-condition proxy.
2. **High `F-02`** — `coldStore` is a dead seam: stamped but never read, so cold stores take generic damage.
3. **Medium-High `F-03`** — incident loss posts once then escalates; `lossPerDayCents` is misleading.

Full list and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Now fixed / no longer reproducing this pass

None fully resolved. `F-04` is **partially mitigated**: `floodProtectedThroughDay` and `lastFloodDamageEventId` were added since the prior audit, but the damage path clears the protection flags on first use and ignores the through-day, so multi-night floods still damage protected assets.
