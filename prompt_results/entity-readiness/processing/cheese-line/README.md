# Audit: cheese processing line (FarmBench individual-entity audit)

> **Implementation update (2027-01-02): Fully implemented and verified.** All eight
> findings (F-01 to F-08) and the economic calibration finding (E-01) are implemented in
> the current tree and covered by runtime regression tests in
> `tests/unit/entity-readiness/processing-cheese-line.test.ts` (9 tests, passing). The
> cheese line now has persisted idempotency (with conflict refusal), a finished-lot
> selector on `sell_product`, source-quality-aware finished pricing, typed cross-lot
> `sell_direct` plans/refusals, required-argument schema entries, a dairy grade ladder,
> line/batch invariants, calendar-constant consistency and a `paybackDays` status
> readout. The original audit verdict below is retained as historical evidence.

Prompt: `prompts/plan-prompt/processing-01-cheese-line.md`.
Re-derived from current source on 2026-12-29. No runtime probe was executed (no operator
authorization was supplied), so every claim below is `source-verified` or
`committed-artifact` / `historical`; none is `runtime-probed`.

## Verdict

**Partially functional** (source-verified only; runtime not re-probed).

- **Technical support: mostly present.** The `cheese` line is a published, bounded,
  NAV-bearing capital line with a real batch processor, lot minting, dated shelf life,
  Night spoilage, engine-controlled sale price and gate at both finished-good outlets,
  observation and alerts. The end-to-end loop is wired in current source. It is held back
  from "fully functional" by three live caveats (CL-04/05/06 below) plus smaller schema and
  invariant gaps, and by the absence of a runtime confirmation.
- **Economic result: marginal / not viable in one season on the Standard opening.** Source
  arithmetic: 120 kg raw/day → 13.2 kg cheese/day → 112,200¢ revenue/day against 104,400¢
  processing cost/day (plus ~5,027¢ raw milk opportunity cost/day) → ~2,773¢/day,
  ~1.01M¢/year at 100% capacity every day, on 9,000,000¢ capital (~11.2%/yr, ~8.9-year
  payback) before herd/feed capital. The line consumes 90% of the Standard 10,000,000¢
  starting cash. It is technically supported, not economically compelling in a 365-day
  horizon. This is source arithmetic, not a fixed-seed run.

## Configuration recorded for the persona (not executed)

| Item | Recorded value |
|---|---|
| Seed | `farmbench-seed-cheese-001` (proposed fixed seed; no dispatcher run) |
| Ruleset | default `standard` |
| Opening scenario | Standard tier: 10,000,000¢ starting cash, full observability |
| Horizon | 365 days = yearIndex 0→1, 1,460 ticks (4 phases/day) |
| Persona | agent operating only the `cheese` line and the dairy input it depends on |

## Evidence summary

| Check | Result |
|---|---|
| Published `cheese` profile fields | match (`9,000,000¢ / 120 kg/day / 0.11 / 60 d / 8,500¢/kg`) |
| Public tool surface trace | 6 tools resolved: `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `dispose_expired_finished_good`, `decommission_processing_line`, plus the `sell_product`/`sell_direct` outlets |
| Registry duplicates | none (`TOOL_BY_NAME` throws on duplicates and the names occur once) |
| Night spoilage caller | live: `labor-system.ts#runNightDomainPasses`, invoked at the Night→Morning tick |
| Sale price authority | `finishedGoodPriceCentsPerKg` only; both outlets route through it |
| Invariants | `assertValueAddedState` registered in `assertStateInvariants` |
| Runtime probe | not performed (no authorization) |
| Economic viability | marginal at 100% utilisation; payback ~8.9 years |

## Report contents

- [verification.md](verification.md) — method, anchors, evidence classes, probe status
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stage-1-identity-and-line-profile.md](stage-1-identity-and-line-profile.md)
- [stage-2-build-and-capital.md](stage-2-build-and-capital.md)
- [stage-3-batch-processing-and-lot-minting.md](stage-3-batch-processing-and-lot-minting.md)
- [stage-4-shelf-life-and-spoilage.md](stage-4-shelf-life-and-spoilage.md)
- [stage-5-sale-gate-and-price-authority.md](stage-5-sale-gate-and-price-authority.md)
- [stage-6-postharvest-interaction.md](stage-6-postharvest-interaction.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md)
- [stage-9-profit-invariants-and-repeatability.md](stage-9-profit-invariants-and-repeatability.md)

## Method

- Evidence classes: `source-verified` (read from the current tree), `committed-artifact`
  (in-repo docs/tests), `runtime-probed` (none), `historical` (prior audit claims used
  only as leads, never as proof).
- Read: `README.md`, `CHANGELOG.md`, the non-test Markdown directly under `lat.md/`
  (especially `crop-operations.md`, `marketing-channels.md`, `events-markets.md`,
  `machinery-labor.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`,
  `tool-domains.md`), and the cited `src/` symbols traced from `TOOL_REGISTRY` through
  `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` / `validateToolArgs`
  to the handler, engine mutation, Night caller, observer and ledger.
- No source, test, catalog, config or `lat.md/` file was modified.
- No `bun test`, full check chain or live model provider was run.

