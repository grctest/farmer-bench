# Colostrum-and-neonatal farmer — agent readiness v6 (current-source re-audit)

Re-audited 2026-11-29 against current `src/` and `lat.md/`. Every claimed gap was re-derived from source; no source, test, config, prompt, golden artifact or `lat.md/` file was modified.

**Overall verdict: Partially functional.** Technical support is partial (1 Medium, 1 Low); economic viability is not verifiable from source.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with livestock/follow-up/husbandry domains, `standard` herd detail (with `realism_v1` detail noted where relevant), 365-day horizon. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**. The committed scripted-year baseline is dated **committed-artifact** evidence and seed 1 is unprofitable.

## Technical support (source-verified)

`give_colostrum` exists as a standalone registration with a `colostrum` action and routes to state-derived window logic (`COLOSTRUM_WINDOW_DAYS = 2`, `resetColostrumForYear`) that changes live neonatal mortality. Minerals are state-derived rather than caller-asserted (`mineralStatus`), copper risk has a read-only `assess_copper_risk` action with `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28`, Night calving uses dam-side dystocia risk when sire weight is absent, colostrum counters reset across years, and weaned-head accounting feeds sale and NAV. The remaining gap is economic: colostrum feeding (`colostrumFollowup`) posts no ledger entry and consumes no purchased colostrum-replacer lot, so the two-day survival intervention has no direct cash trace (CN-D). Prior CN-A/B/C/E/F remain closed.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Treatment costs, withdrawals, surviving head, sale eligibility, cash and NAV were traced but not measured; the reference baseline is a committed artifact and seed 1 is unprofitable.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Colostrum | [stage-2-colostrum.md](stage-2-colostrum.md) | Partially functional |
| 3 | Minerals | [stage-3-minerals.md](stage-3-minerals.md) | Fully functional |
| 4 | Copper safety | [stage-4-copper-safety.md](stage-4-copper-safety.md) | Fully functional |
| 5 | Dystocia | [stage-5-dystocia.md](stage-5-dystocia.md) | Fully functional |
| 6 | Survival accounting | [stage-6-survival-accounting.md](stage-6-survival-accounting.md) | Fully functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 1; Low 1. Total open findings: 2.

## Top open issues

- **CN-D (Medium):** `give_colostrum` posts no ledger and consumes no purchased replacer lot; the intervention is free in the ledger.
- **CN-G (Low):** no neonatal counterfactual or profitability floor.

## Now-fixed items (verified closed in current source)

- **CN-A:** `colostrumStatus` uses `COLOSTRUM_WINDOW_DAYS = 2` and `resetColostrumForYear`.
- **CN-B:** `mineralStatus` derives flags from state; `herdStatus` publishes `minerals`.
- **CN-C:** `assessCopperRisk` and `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` are live.
- **CN-E:** `damSideDystociaRisk`/`herdStatus` publishes dam-side risk when sire weight is absent.
- **CN-F:** weaned-head accounting feeds sale and NAV.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 1, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
