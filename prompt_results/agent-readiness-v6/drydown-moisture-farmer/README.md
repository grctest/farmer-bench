# Grain dry-down and moisture farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` by direct reads. Prior v6 text (`b22a8a34`) is **historical** only; all claims re-derived from current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` · opening default/base (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified** unless labelled **committed-artifact**/**historical**. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Harvest moisture, drying, aeration, wet-grain Night shrink and sale parity are source-supported with live callers and one-time postings. Four Low seams remain: an uncalled `resolveAerationHumidity` helper (V31-01), a preview-only discount label not mirrored in `sell_spot` (V31-02), a doc/helper precedence contradiction (V31-03), and newly verified schema omissions for dryer target/hours (V31-04).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day moisture-season run; the committed reference year is unprofitable on seeds 1–3 (root README, **committed-artifact**) and does not prove this persona.

## Scope

Seven stages of prompt 31 §3. Bin capital, elevator choice, contracts and processing excluded except where a moisture decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 4 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Cut timing | Fully functional by source | [stage-2-cut-timing.md](stage-2-cut-timing.md) |
| 3 | Drying | Partially functional | [stage-3-drying.md](stage-3-drying.md) |
| 4 | Aeration and equilibrium | Partially functional | [stage-4-aeration-equilibrium.md](stage-4-aeration-equilibrium.md) |
| 5 | Wet-grain risk | Fully functional by source | [stage-5-wet-grain-risk.md](stage-5-wet-grain-risk.md) |
| 6 | Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V31-01 (Low)** — `resolveAerationHumidity` (`harvest-moisture.ts:323`) is a definition-only helper; live aeration uses `storageAirForDay` (`storage-logistics.ts:213-243`).
2. **V31-02 (Low)** — `moistureDiscountCents` is preview-only; `sell_spot` renames it `moistureDiscountPreviewCents` (`logistics.ts:1982-1983`) without the disclosure string present in `observability.ts:1777`.
3. **V31-03 (Low)** — doc/helper precedence contradiction: `storageAirForDay` is the sole humidity authority while the unused helper documents caller-RH precedence.

## Now-fixed / re-verified items

- No prior V31 finding was resolved. **V31-04 is a new Low**: `targetMoisturePct`, `availableHours` and `maxMoisturePct` are read by `storage.ts#dryBatch:624-642`/`#estimateStorage:1321-1325` but absent from both schema vocabulary files, so the closed validation schema rejects them; engine-derived targets apply. All three prior findings remain open at Low.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Low 4 open finding(s). No prior finding was resolved in this re-run. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
