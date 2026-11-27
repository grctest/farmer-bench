# Body-condition and reserve farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial; economic viability is not verifiable from source.

The assigned prompt, non-test `lat.md/` design/implementation-map docs, `README.md` and `CHANGELOG.md` were read, then all claims were re-derived from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe or live provider was run. Evidence labels are **source-verified**, **committed-artifact** and **historical**; no **runtime-probed** claim.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening scenario with the livestock/animal-care/forage domains, `standard` herd detail (with `realism_v1` cohort/individual detail noted where relevant), 365-day horizon. No run was performed.

## Technical support (source-verified)

Body-condition scoring/trend, reserve-cover days, quality reports, freeze effects, sequential allocation and Night mortality are live and `get_herd_status` publishes the key readouts; the previously advertised-but-unregistered `feed_livestock` enabling tool is now `manage_livestock`. Gaps remain: worst hunger/thirst tier and affected-head counts are visible only in realism cohort detail, cull/auction book value ignores condition, and no persona counterfactual is published.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Feed/water top-up costs, survival, production, cull value, inventory, cash and NAV were traced but not measured; the reference baseline is a committed artifact and seed 1 is unprofitable.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Scoring | [stage-2-scoring.md](stage-2-scoring.md) | Partially functional |
| 3 | Reserves | [stage-3-reserves.md](stage-3-reserves.md) | Partially functional |
| 4 | Shortage tiers | [stage-4-shortage-tiers.md](stage-4-shortage-tiers.md) | Partially functional |
| 5 | Mortality | [stage-5-mortality.md](stage-5-mortality.md) | Partially functional |
| 6 | Recovery | [stage-6-recovery.md](stage-6-recovery.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 2; Low 1. Prior BC-01 (phantom `feed_livestock` tool) is **closed** in current source.

## Top open issues

- **BC-02 (Medium):** hunger/thirst tiers and affected heads are visible only in realism cohort detail.
- **BC-03 (Medium):** cull/auction value prices weight and genetics only, so condition vigilance is not rewarded at sale.
- **BC-04 (Low):** no condition/reserve counterfactual or profitability floor.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
