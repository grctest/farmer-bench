# Contract and derivatives marketer - agentic readiness audit (re-run)

Source-only audit of the elevator-contract marketer persona (HTA/basis/min-price
locks, rolls/cancels, buyer defaults, receivables, options hedge) against
current source. No runtime probe was run.

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Verdict

**Partially functional.** Technical support and economics are reported
separately.

- **Technical support:** the contracting and hedging surface is real and
  engine-priced. Forward/HTA/basis/min-price contracts are clamped to engine
  offers and published bands; roll/cancel reprice from the engine spot and
  clamp fee overrides; settlements and collections post once; buyer defaults
  haircut receivables, blacklist appealably and schedule collections; option
  premiums/margins/settlement use engine marks and ignore caller underlying
  prices; futures margin is cash-funded with cure days; marketing-plan and
  report-day effects are record-and-once. The main gap is that the "hedge"
  constraint on options and futures is not enforced at all (naked positions
  are allowed), and rolling a forward contract defaults its new delivery day
  to today.
- **Economic viability:** **not established**. No fixed-seed 365-day run
  exists in this re-run.

## Documents

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads |
| [stage-2-locking-price.md](stage-2-locking-price.md) | Price locking |
| [stage-3-living-with-contracts.md](stage-3-living-with-contracts.md) | Roll/cancel/force majeure |
| [stage-4-collection.md](stage-4-collection.md) | Delivery, receivables, defaults, appeal |
| [stage-5-options-hedge.md](stage-5-options-hedge.md) | Options and futures hedge |
| [stage-6-plans-forecasts.md](stage-6-plans-forecasts.md) | Plans, forecasts, report days |
| [stage-7-profit.md](stage-7-profit.md) | Profit, repeat, durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, fixes, regressions |
| [verification.md](verification.md) | Verified/not verified, queries, limits |

## Evidence labels

`source-verified`, `committed-artifact`, `runtime-probed`, `historical`. Every
claim here is `source-verified` unless stated otherwise.

## Prior-finding status re-derived from source

- V35-01 (repeated-settlement money mint) - **verified closed**: option
  settlement refuses a non-open position (`ALREADY_SETTLED`,
  `advanced-systems.ts:1178-1190`), the exchange fee is once-keyed
  (`advanced-systems.ts:1280-1290`), and futures margin deposits only adjust
  the margin account with a deposit that must reach the standing-aware floor to
  cure a call (`market-system.ts:1263-1330`).
- V35-02 (hedge constraints not enforced at settlement) - **still open,
  Medium**: grep for `hedge` finds no physical-grain backing check in the
  options or futures paths.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 1 |
