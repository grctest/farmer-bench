# Market-data terminal (`market_terminal`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/sensor-05-market-data-terminal.md` for the installed `market_terminal` sensor. Re-derived from current source on 2026-12-29 (source-first; no prior audit was used to establish status).

## Verdict

**Fully functional (after implementation)** — all findings F1–F7 from this audit are implemented in the current tree and verified by the regression suite `tests/unit/entity-readiness/sensor-market-data-terminal.test.ts` (6 tests, 44 expectations, all passing). See the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

- Original audit (source-only, 2026-12-29): **Partially functional** — source-verified for the core loop; runtime behaviour was not re-probed.
- Technical support: the live five-stage loop exists in source for the `price` advice path (catalog → purchase → farm-wide install → `marketSensorMultiplier` → lag-delivered price signal → `sell_spot` price effect → cash/ledger/NAV/expiry). The gaps found in the audit — market-topic coverage (basis/HTA/supply_shock), bundled-catalog parity, farm-wide helper coercion, residual mapping, unbounded sensor bookkeeping, response echo, and expired-record counts — are all fixed and regression-tested. No Critical (core-loop blocker, state corruption, harness crash, money mint) or High defect was found on the live path.
- Economic result: not measured. Source arithmetic only: 12,000c purchase for 0.5 owner-hours, 12,000c NAV residual at par (6,000c forced liquidation), and a maximum per-sale decision delta of `ADVICE_SALE_PRICE_CAP_BPS` = 100 bps (1%). Break-even requires ≈1,200,000c of signal-led sale value at the full cap (e.g. 2,400 bu corn at 500c/bu); profitability is not established without a fixed-seed probe.

## Fixed probe parameters (recorded; NOT executed)

| Parameter | Value |
|---|---|
| Seed | `sensor-market-terminal-audit-2026-12-29` |
| Ruleset | default `resolveRunConfig` (difficulty `standard`, observability `full`, default run modes) |
| Opening scenario | standard scenario from `buildStartingState` (`yearIndex 0`, day 1, phase `morning`); `createSession` stamps `marketRhythmEnabledBy: 'createSession'` |
| Horizon | 365 days / 1,460 ticks (year 0 day 1 → day 365) |
| Dispatcher probe | **not run** — no explicit operator authorization was supplied |

Source-derived arithmetic can prove impossibility (none found here); it cannot prove a dispatcher path succeeds.

## Evidence classes used

- `source-verified` — resolved in the current tree during this pass.
- `committed-artifact` — checked-in tests/documentation dated by the repository; evidence that a path was exercised before, not proof of today's runtime.
- `runtime-probed` — none in this pass.
- `historical` — the remediation notes in the prompt (MT-01..MT-04) and prior report claims.

## Report contents

- [stages.md](stages.md) — stage summary table
- [stage-1-catalog-identity-and-acquisition.md](stage-1-catalog-identity-and-acquisition.md)
- [stage-2-farm-wide-install.md](stage-2-farm-wide-install.md)
- [stage-3-noise-reduction-authority.md](stage-3-noise-reduction-authority.md)
- [stage-4-decision-reach.md](stage-4-decision-reach.md)
- [stage-5-settlement-and-recurrence.md](stage-5-settlement-and-recurrence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Source-first: started at `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, followed `availableToolsForState`, `validateToolArgs`, `invokeTool`, then handler → engine mutation → Night caller → observation → ledger/NAV/invariants.
- No `bun test`, full check chain, or live model provider was run. No source, test, catalog, config or `lat.md/` file was modified.
- All cited `src/...ts#symbol` anchors were checked for presence, export and call sites in the current tree; `lat.md/` references were checked for path/anchor resolution.
- Tool availability predicates, schemas and result codes were verified by reading the registry and dispatcher, not by invoking them.

## Stage status (summary)

| Stage | Status | Evidence class | Note |
|---|---|---|---|
| 1 Catalog identity and acquisition | functional | source-verified + regression-tested (F1, F5) | one `buy_sensor`/`get_sensors` entry each; unknown id rejected; caller price ignored; bundled `sensors.json` now matches `SENSOR_CATALOG` row for row |
| 2 Farm-wide install | functional | source-verified + regression-tested (F2) | `fieldScope` coerces farm-wide to `null`; `createInstalledSensor` coerces too; duplicate refused non-destructively |
| 3 Noise reduction authority | functional | source-verified + regression-tested (F6) | tightens every price-grounded market topic (`price`, `basis`, `hta`, `supply_shock`); no `options` topic exists in `ADVICE_TOPICS` |
| 4 Decision reach | functional | source-verified + regression-tested (F6) | fresh delivered price signal moves `sell_spot` within 100 bps; contract rails now benefit from the terminal; `advice_sale` opportunity + observation expose the feed |
| 5 Settlement and recurrence | functional | source-verified + regression-tested (F3, F4, F7) | one cash debit; NAV residual via catalog lifetime; persists across the year boundary; expired records pruned nightly; never a price authority |

