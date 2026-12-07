# Verification (V35)

## Fixed setup

- seed `42`, current ruleset, opening scenario `standard diversified farm`,
  horizon `365` days.
- Runtime: **not re-probed**.

## Verified (source-verified)

- Marketing/option/plan tools are registered in the five registry groups named
  in the prompt (`markets.ts`, `advanced-systems.ts`, `market-channels.ts`,
  `info-economy.ts`, `market-rhythm.ts`).
- Forward pricing uses the engine mark with a caller fallback only when the mark
  is absent, and floors/basis are clamped (`marketing-contracts.ts:528-583`).
- Roll/cancel fee overrides are band-checked and flagged when ignored
  (`marketing-contracts.ts:1497-1516,1563-1582`).
- Option settlement derives exercise from the engine mark and ignores caller
  mark/exercise (`advanced-systems.ts:930-946`), is once-only (`:902-907`), and
  avoids double-charging premium (`options.ts:473-498`).
- Futures margin helpers exist (`market-system.ts:1060,1122-1126,1853,1888`).
- No physical-hedge check exists in `options.ts` (repo-wide read): V35-02 open.

## Not verified

- No dispatcher call, no 365-day run, no terminal ledger/receivables/margin/NAV,
  no second cycle. Economic viability unproven.

## Queries used

- `grep` for options/market-system exports
- `grep validateStrike` in `options.ts`
- `grep basePriceCentsPerUnit` across `src/farmbench`
- direct reads of `marketing-contracts.ts` and `advanced-systems.ts`

## Evidence summary

Source-verified only. V35-01 re-derived resolved; V35-02 re-derived open Medium;
two Low findings derived from source.
