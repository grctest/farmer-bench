# Market-data terminal (`market_terminal`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/sensor-05-market-data-terminal.md` for the installed `market_terminal` sensor. Re-derived from current source on 2026-12-29 (source-first; no prior audit was used to establish status).

## Verdict

**Partially functional** — source-verified for the core loop; runtime behaviour was not re-probed.

- Technical support: the live five-stage loop exists in source for the `price` advice path (catalog → purchase → farm-wide install → `marketSensorMultiplier` → lag-delivered price signal → `sell_spot` price effect → cash/ledger/NAV/expiry). Partial gaps were found in market-topic coverage (basis/HTA/options/supply_shock reads get no noise reduction), bundled-catalog parity, and several latent helper/reporting edges. No Critical (core-loop blocker, state corruption, harness crash, money mint) or High defect was found on the live path.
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
| 1 Catalog identity and acquisition | functional (with catalog-parity caveat) | source-verified | one `buy_sensor`/`get_sensors` entry each; unknown id rejected; caller price ignored, not honoured |
| 2 Farm-wide install | functional (latent helper edge) | source-verified | `fieldScope` coerces farm-wide to `null`; duplicate refused non-destructively |
| 3 Noise reduction authority | partial | source-verified | tightens `price` topic only; `basis`/`hta`/`options`/`supply_shock` are not reduced |
| 4 Decision reach | functional for price-led spot sales | source-verified | fresh delivered price signal moves `sell_spot` within 100 bps; `advice_sale` opportunity + observation expose the feed |
| 5 Settlement and recurrence | functional (latent helper mapping) | source-verified | one cash debit; NAV residual via catalog lifetime; persists across the year boundary; never a price authority |

