# Colostrum-and-neonatal farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial; economic viability is not verifiable from source.

The assigned prompt, non-test `lat.md/` design/implementation-map docs, `README.md` and `CHANGELOG.md` were read, then all claims were re-derived from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe or live provider was run. Evidence labels are **source-verified**, **committed-artifact** and **historical**; no **runtime-probed** claim.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening scenario with the livestock/follow-up/husbandry domains, `standard` herd detail (with `realism_v1` detail noted where relevant), 365-day horizon. No run was performed.

## Technical support (source-verified)

`give_colostrum` exists as a standalone registration with a `colostrum` action and routes to state-derived window logic that changes live neonatal mortality. Minerals are state-derived rather than caller-asserted, copper risk has a read-only `assess_copper_risk` action, Night calving uses dam-side dystocia risk when sire weight is absent, colostrum counters reset across years, and weaned-head accounting feeds sale and NAV. The remaining gap is economic: colostrum feeding posts no ledger and consumes no purchased replacer lot, so the intervention has no direct cost trace.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Treatment costs, withdrawals, surviving head, sale eligibility, cash and NAV were traced but not measured; the reference baseline is a committed artifact and seed 1 is unprofitable.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Colostrum | [stage-2-colostrum.md](stage-2-colostrum.md) | Partially functional |
| 3 | Minerals | [stage-3-minerals.md](stage-3-minerals.md) | Partially functional |
| 4 | Copper safety | [stage-4-copper-safety.md](stage-4-copper-safety.md) | Partially functional |
| 5 | Dystocia | [stage-5-dystocia.md](stage-5-dystocia.md) | Partially functional |
| 6 | Survival accounting | [stage-6-survival-accounting.md](stage-6-survival-accounting.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 1; Low 1. Prior CN-A, CN-B, CN-C, CN-E and CN-F are **closed** in current source.

## Top open issues

- **CN-D (Medium):** `give_colostrum` posts no ledger and consumes no purchased replacer lot; the intervention is free in the ledger.
- **CN-G (Low):** no neonatal counterfactual or profitability floor.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
