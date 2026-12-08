# Verification - futures curve

## Fixed evidence setup

- Seed: 42. Ruleset: current single mode. Scenario: "standard diversified farm". Horizon: 365 days.
- Runtime behaviour: **not re-probed**; no dispatcher probe was authorised.

## Verified in current source

- `FuturesPosition` stores `expiryDay`/`expiryYearIndex`: `src/farmbench/engine/markets.ts:101-122`.
- Carry and convergence constants: `markets.ts:135-139`.
- `futuresQuoteCents` is expiry-dependent (seasonal ratio and carry): `markets.ts:616-658`.
- `futuresMarkPriceCents` blends the quote toward spot by remaining days: `markets.ts:664-693`.
- `buy_futures` enters at the quote, not spot: `src/farmbench/tools/registry/markets.ts:1083-1090`.
- `close_position` exits at the mark: `registry/markets.ts:1216-1231`.
- `get_futures_curve` is exposed and quotes several delivery days: `src/farmbench/tools/registry/quotes.ts:143-206`.
- `roll_futures` exists and prices both legs: `src/farmbench/tools/registry/advanced-systems.ts:1186-1330`.
- `CONTRACT_FEE_BANDS` excludes exchange-traded futures/options: `src/farmbench/engine/calibrated-finance.ts:31-45`.

## Could not verify

- Any 365-day cash/NAV outcome for carry or a roll (no probe).
- Live dispatcher reachability of `roll_futures` (registration and phase only).
- Whether the committed baseline includes a curve trade (not re-run).

## Queries used (rg patterns)

`FUTURES_CARRY_BPS_PER_DAY|FUTURES_CONVERGENCE_DAYS|futuresQuoteCents|futuresMarkPriceCents`, `buy_futures|close_position|roll_futures`, `CONTRACT_FEE_BANDS`, `get_futures_curve`.

## Evidence-class summary

- source-verified: stages 1-7 and F10-01..F10-06.
- committed-artifact: scripted futures scenario and reference baseline (not rechecked).
- runtime-probed: none.

## Overall verdict

**Partially functional.** Technical support is real and the prompt's "spot regardless of expiry" premise is false. Economic result: **unsound**, because entry and exit use different price authorities, creating a riskless short round-trip profit (F10-01).

## Enhancement pass

- Re-verified against current source (2026-12-08), no probe:
  - `FuturesPosition` fields `markets.ts:101-122`; carry/convergence `:135-139`.
  - Quote `:616-658`; mark blend `:664-693`; entry `registry/markets.ts:1083-1090`; exit `:1216-1227`.
  - Curve year mismatch `quotes.ts:185-192` vs `registry/markets.ts:1071-1074`.
  - Roll spread `advanced-systems.ts:1226-1255`, mark stamp `:1291-1302`.
  - Constants absent from `src/farmbench/catalog` (grep `futures|carry|convergence`).
  - Scripted futures scenario `runner/scripted.ts:1116-1133`.
- Grep queries used: `futuresQuoteCents|futuresMarkPriceCents|FUTURES_CARRY_BPS_PER_DAY|FUTURES_CONVERGENCE_DAYS`; `buy_futures|close_position|roll_futures`; `CONTRACT_FEE_BANDS`; `get_futures_curve`; `IGNORED_SALE_PRICE_ARGS`.
- Could not re-verify: any 365-day cash/NAV outcome and live dispatcher reachability (no probe authorised).
- Evidence-class summary: source-verified for every re-checked claim; runtime-probed 0; committed-artifact not rechecked.
