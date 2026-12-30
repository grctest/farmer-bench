# Futures position — FarmBench individual-entity audit

Audit of the single `futures position` instrument (`Futures`, a marked-to-market
futures position with margin) for `prompts/plan-prompt/finance-05-futures-position.md`,
re-derived from current source on 2026-12-29.

## Verdict

**Partially functional**

- **Technical support:** the core instrument loop exists end to end in source —
  six registered tools (`buy_futures`, `close_position`, `roll_futures`,
  `deposit_futures_margin`, `get_futures_positions`, `get_futures_curve`),
  term-structure entry/exit pricing, single-sourced margin/carry constants,
  a balanced `futuresSettlementEntries` posting, nightly mark-to-market,
  expiry settlement, a three-night margin-call cure window with a live
  `deposit_futures_margin` path, NAV inclusion, and persisted-state invariants.
  Three defects still break the advertised contract: the cure tool's ordinary
  rejection code is unregistered (turning it into a `HARNESS_ERROR`), a
  recovered position keeps a stale margin-call deadline, and the default
  observation prunes the `marketPositions` slice so an active margin call is
  not visible without an explicit read.
- **Economic result:** not established by this pass. No fixed-seed
  365-day dispatcher run was executed (source-only audit); committed 2026-12
  probe artifacts are treated as historical and were not replayed.
- **Evidence classes used:** `source-verified` for every current claim;
  `committed-artifact` only where a historical probe is cited; no
  `runtime-probed` claims.

## Fixed persona, seed and horizon

- Seed: `3` (the published fallback seed; `scenario-library.ts#LENS_COUNTERFACTUAL_FALLBACK_SEED`).
- Ruleset: `standard` (`difficulty: standard`, no realism/perturbation seams).
- Opening scenario: canonical `standard` (`buildOpeningState(catalog, 'standard')`;
  clock `yearIndex 0, day 1, morning, ticks 0`; opening cash 10,000,000¢).
- Horizon: 365 days = 1,460 ticks (morning/afternoon/evening interactive, night
  close; 4 phases per day).
- Agent loop: read terms → open a cash-margined hedge → honour the nightly
  mark and any margin call → close, roll or let it expire → read NAV and
  standing. The futures position is financial state, not a hedging strategy.

## Stage verdicts

| Stage | Document | Verdict |
|---|---|---|
| 1. Identity and terms | [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) | Fully functional (source) |
| 2. Opening and eligibility | [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) | Partially functional |
| 3. Pricing and settlement math | [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) | Fully functional (math); partial settlement edges |
| 4. Nightly life and deadlines | [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) | Partially functional |
| 5. Cross-instrument gates | [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) | Partially functional (margin/covenant accounting) |
| 6. Reputation and standing | [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) | Partially functional |
| 7. Observation and alerts | [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) | Partially functional |
| 8. Failure modes and recovery | [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) | Partially functional |
| 9. Profit, invariants and repeatability | [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) | Not verifiable (economics); source-verified for invariants |

## Severity summary

| Id | Severity | Finding |
|---|---|---|
| FUT-04 | High | `deposit_futures_margin` returns unregistered `INVALID_DEPOSIT`, which the dispatcher converts to `HARNESS_ERROR` |
| FUT-05 | Medium | `get_futures_curve` schema rejects the handler's `crop` and `deliveryDays` arguments |
| FUT-06 | Medium | A futures position that recovers above maintenance keeps its stale margin-call deadline |
| FUT-07 | Medium | Margin-call cure window is truncated at the crop-year boundary |
| FUT-08 | Medium | Default observation prunes `sales.marketPositions`, hiding an active margin call |
| FUT-09 | Medium | A forced futures liquidation records no reputation/default consequence |
| FUT-10 | Medium | Open futures margin is excluded from covenant current assets / working capital |
| FUT-11 | Low | Expiry and forced liquidation omit the close-side exchange fee |
| FUT-12 | Low | Declared `priceCentsPerBu` is accepted and silently ignored on `buy_futures` |
| FUT-13 | Low | `get_futures_positions` always points at `close_position`, even on an empty book |
| FUT-14 | Low | The observation's per-position `enablingTool` is `buy_futures` even while a position is open |
| FUT-15 | Low | `buy_futures` defaults `deliveryDay` to today, expiring the same Night |
| FUT-16 | Low | Uncovered futures loss sits in `accounts_payable` with no payable-wall row or repayment path |
| FUT-17 | Low | `buy_futures` declares `crop_id` but only reads `crop` |
| FUT-18 | Low | `quantityBu` accepts fractional bushels (no integer check) |
| FUT-19 | Low | Stale `FuturesPosition` docstring says 4% maintenance |
| FUT-20 | Low | `nightlyPositionMarks` has only test callers |

Full detail, exact fixes, and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
Method and limitations: [verification.md](verification.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md)
- [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md)
- [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md)
- [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md)
- [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md)
- [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md)

## Method

- Read all non-test Markdown under `lat.md/` (excluding `tests/**` and `.cache/**`),
  root `README.md` and `CHANGELOG.md`; treated `lat.md/tool-catalog.md`,
  `tool-plumbing.md` and `tools.md` as the current implementation map.
- Re-derived the live path from `TOOL_REGISTRY` → `providerVisibleTools` /
  `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` /
  `normalizeToolArgKeys` → `invokeToolCore` → handler → engine mutation →
  Night caller → observation → scoring → invariants.
- Did not run `bun test`, the full check chain, or any live model provider, and
  did not run a fixed-seed dispatcher probe (no operator authorization).
- No source, test, catalog, configuration or `lat.md/` file was modified.
