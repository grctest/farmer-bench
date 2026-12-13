# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified
  farm". Horizon: 365 days.
- No dispatcher probe, harness run, `bun test`, full check chain or live model provider was
  used. Runtime behaviour is **not re-probed**; every claim is **source-verified** from the
  current tree.
- No mount errors were encountered while reading this project.

## What was verified

- Fee schedule and helper: `src/farmbench/engine/calibrated-finance.ts:30-120`
  (`CONTRACT_FEE_BANDS`, `deferredPayStorageFeeCents`).
- Deferred-pay signing, delivery, receivable and collection:
  `src/farmbench/engine/marketing-contracts.ts:400-700`, `:820-1000`, `:1120-1500`.
- Buyer-default constants, marker and appeal evidence:
  `src/farmbench/engine/marketing-contracts.ts:140-200`.
- Collection caller and phase: `src/farmbench/engine/market-system.ts:500-560`.
- Tool surface: `src/farmbench/tools/registry/markets.ts:420-720`;
  `src/farmbench/tools/registry/quotes.ts:720-820`;
  `src/farmbench/tools/registry/market-channels.ts:260-380`.
- Contract invariants: `src/farmbench/engine/state/invariants.ts:1630-1740`.
- NAV and deferred clawback: `src/farmbench/engine/scoring.ts:1063-1160`,
  `:1608-1741`; `src/farmbench/season/attempt.ts:130-175`.
- Observation and alerts: `src/farmbench/engine/observe-alerts.ts:540-600`;
  `src/farmbench/engine/observe-views.ts:1470-1490`.

## What could not be verified

- The actual seed-1 deferred-pay run: whether an agent signs, delivers and collects, the exact receivable and cash amounts, and whether the Evening tick ordering ever delays collection past day 365. No runtime probe was authorized.
- Whether the pending receivable is ever marked for terminal clawback in a real run (the exposure is config-driven, not state-derived).

## Queries used

- `grep` over `src/farmbench` for `deferredPayStorageFeeCents`, `CONTRACT_FEE_BANDS`,
  `deferredPayStorage`, `BUYER_DEFAULT_HAIRCUT_PCT`, `buyerDefaultKey`, `buyer_default`,
  `settleDueForwardContracts`, `pending_payment`, `receivableCents`, `paymentYearIndex`,
  `contractFeeBandMenu`, `deferredSaleClawbackCents`, `DEFERRED_SALE_SETTLEMENT_RISK_PCT`,
  `deferredSaleExposureCents`, `contractFeeBandMenu`.
- Direct reads of the cited files and of the listed `lat.md` sections.
- `lat search` / `lat locate` returned no sections in this workspace during the run, so
  direct reads and `grep` were used instead.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all 7 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Known-good checks

- The deferred contract is validated and persisted with a payment year/day that must fall
  strictly after delivery (`src/farmbench/engine/state/invariants.ts:1650-1670`).
- Collection posts once and zeroes the receivable
  (`src/farmbench/engine/marketing-contracts.ts:855-915`).
- The haircut arithmetic is balanced when it does run
  (`src/farmbench/engine/marketing-contracts.ts:860-890`).
