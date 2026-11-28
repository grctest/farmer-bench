# Grain dry-down and moisture farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC), by direct reads after commits `d65e9624` and `b22a8a34`. Prior v6 deliverables (2026-11-27 20:11) are **historical** leads only; every gap below was re-opened in current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` (default) · opening scenario: default/base opening state (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified**, **committed-artifact**; **historical** for prior text. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Harvest moisture, drying, aeration, wet-grain Night shrink and sale parity are source-supported with live callers. Three localized seams remain: an uncalled `resolveAerationHumidity` helper (V31-01), a preview-only moisture discount label not mirrored in `sell_spot` (V31-02), and a doc/helper precedence contradiction (V31-03). All are Low; no core-loop blocker source-verified.
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day moisture-season probe was run; the committed reference year is unprofitable on seeds 1–3 (root README, committed-artifact) and does not prove this persona.

## Scope

Seven stages of prompt 31 §3: orientation, cut timing, drying, aeration/equilibrium, wet-grain risk, sale, profit. Bin capital, elevator choice, contracts and processing are excluded except where a moisture decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Cut timing | Fully functional by source | [stage-2-cut-timing.md](stage-2-cut-timing.md) |
| 3 | Drying | Fully functional by source | [stage-3-drying.md](stage-3-drying.md) |
| 4 | Aeration and equilibrium | Partially functional | [stage-4-aeration-equilibrium.md](stage-4-aeration-equilibrium.md) |
| 5 | Wet-grain risk | Fully functional by source | [stage-5-wet-grain-risk.md](stage-5-wet-grain-risk.md) |
| 6 | Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V31-01 (Low)** — `resolveAerationHumidity` (`harvest-moisture.ts:323`) is an uncalled helper; the live path uses `storageAirForDay`, which ignores caller RH (`storage-logistics.ts:208-243`).
2. **V31-02 (Low)** — `moistureDiscountCents` is preview-only; `sell_spot` renames the field `moistureDiscountPreviewCents` (`logistics.ts:1982-1983`) but lacks the explicit disclosure text present in `observability.ts:1777`.
3. **V31-03 (Low)** — doc/helper precedence contradiction: `storageAirForDay` is the sole humidity authority; the unused helper documents caller RH precedence.

## Now-fixed / re-verified fixed items

- None. All three prior V31 findings remain open at Low severity in current source (source-verified).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
