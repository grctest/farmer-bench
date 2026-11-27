# Grain dry-down and moisture farmer — agent readiness v6 (source-only)

Source-only audit of the moisture/dry-down tech tree through the public tool surface; no runtime success or persona profitability is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — cut moisture, capacity-capped drying, wet-holding shrink, heating risk and sale parity are live and caller dryer/fuel/rate overrides are ignored; the aeration humidity resolver is an uncalled helper and the harvest moisture discount is preview-only.
- **Economic viability:** Not verifiable — no fixed-seed 365-day moisture-management probe was run.

## Scope

Seven stages of prompt 31 §3; moisture math only, not bin capital, elevator choice, contracts or processing except where a moisture decision changes them.

## Method and evidence

- Assigned prompt read in full; non-test `lat.md/` implementation map plus root `README.md`/`CHANGELOG.md` read first; current `src/` re-derived afterwards. Prior audit material was treated as historical leads only.

- No `bun test`, full check chain, CLI invocation, fixed-seed probe, or live model provider was run. Dispatcher/schema runtime success is **not** claimed.

- Audit frame recorded in every artifact: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |

## Stage documents
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Cut timing | Fully functional | [stage-2-cut-timing.md](stage-2-cut-timing.md) |
| 3 | Drying | Fully functional | [stage-3-drying.md](stage-3-drying.md) |
| 4 | Aeration and equilibrium | Partially functional | [stage-4-aeration-equilibrium.md](stage-4-aeration-equilibrium.md) |
| 5 | Wet-grain risk | Fully functional | [stage-5-wet-grain-risk.md](stage-5-wet-grain-risk.md) |
| 6 | Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V31-01 (Low)** — resolveAerationHumidity is an uncalled helper (engine/harvest-moisture.ts#resolveAerationHumidity:323; engine/storage-logistics.ts#storageAirForDay:213)
- **V31-02 (Low)** — Harvest moisture discount is preview-only (engine/harvest.ts#moistureDiscountCents:193; observability.ts:1771; logistics.ts:1982-1985)
- **V31-03 (Low)** — Moisture-source precedence in docs contradicts the live aeration path (engine/harvest-moisture.ts#resolveAerationHumidity:323-345; tools/registry/storage.ts#aerateStorage:983-995)

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — documents, symbols, evidence classes, limits and unresolved checks.
