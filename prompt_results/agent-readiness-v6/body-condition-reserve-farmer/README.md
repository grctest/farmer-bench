# Body-condition and reserve farmer — agent readiness v6 (current-source re-audit)

Re-audited 2026-11-29 against current `src/` and `lat.md/`. Every claimed gap was re-derived from source; no source, test, config, prompt, golden artifact or `lat.md/` file was modified.

**Overall verdict: Partially functional.** Technical support is partial (2 Medium, 1 Low); economic viability is not verifiable from source.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with livestock/animal-care/forage domains, `standard` herd detail (with `realism_v1` cohort/individual detail noted where relevant), 365-day horizon. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**. The committed scripted-year baseline is dated **committed-artifact** evidence and seed 1 is unprofitable.

## Technical support (source-verified)

Body-condition scoring/trend, reserve-cover days, quality reports, freeze effects, sequential allocation and Night mortality are live, and `get_herd_status` publishes the key readouts; the previously advertised-but-unregistered `feed_livestock` enabling tool is gone (BC-01 closed — no `feed_livestock` registration or reference remains). Gaps remain: worst hunger/thirst tier and affected-head counts are visible only in realism per-head detail (`hungerTierForShare`/`thirstTierForShare` are not consumed by standard `herdStatus`), cull/auction book value prices weight and genetics only (`auctionBookValueCentsPerHead`) so condition vigilance is not rewarded at sale, and no persona counterfactual is published.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Feed/water top-up costs, survival, production, cull value, inventory, cash and NAV were traced but not measured; the reference baseline is a committed artifact and seed 1 is unprofitable.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Scoring | [stage-2-scoring.md](stage-2-scoring.md) | Fully functional |
| 3 | Reserves | [stage-3-reserves.md](stage-3-reserves.md) | Fully functional |
| 4 | Shortage tiers | [stage-4-shortage-tiers.md](stage-4-shortage-tiers.md) | Partially functional |
| 5 | Mortality | [stage-5-mortality.md](stage-5-mortality.md) | Fully functional |
| 6 | Recovery | [stage-6-recovery.md](stage-6-recovery.md) | Fully functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 2; Low 1. Total open findings: 3.

## Top open issues

- **BC-02 (Medium):** hunger/thirst tiers and affected heads visible only in realism cohort detail; standard `herdStatus` has no worst-tier view.
- **BC-03 (Medium):** cull/auction value prices weight and genetics only, so condition vigilance is not rewarded at sale.
- **BC-04 (Low):** no condition/reserve counterfactual or profitability floor.

## Now-fixed items (verified closed in current source)

- **BC-01 (phantom `feed_livestock` tool):** no `feed_livestock` registration or reference remains in `src/farmbench`; `herdStatus` alerts name real enabling tools (`manage_livestock`/`give_colostrum`/`get_observation`).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 2, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
