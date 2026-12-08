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

## Enhancement pass

Re-verified in current `src/farmbench`:

- V35-01 (resolved): `settle_option` rejects non-open positions
  (`advanced-systems.ts:902-907`) and `optionSettlementCashFlowCents` returns
  zero increments for them (`options.ts:473-483`). Confirmed resolved.
- M1/V35-02 (Medium): no physical-grain check in `openOptionPosition`,
  `settleOptionPosition` or `open_option` (`options.ts:202-261,392-444`;
  `advanced-systems.ts:702-876`). Confirmed.
- L1 (Low): caller expiry is bounded only by valid-date and not-before-open
  checks (`options.ts:206-234`; `advanced-systems.ts:735-745`). Confirmed.
- L2 (Low): floor is persisted for any option (`options.ts:257-259`) and only
  read as a function parameter (`:522-535`). Confirmed.
- NEW-01 (High): duplicate caller `positionId` is accepted by `open_option`
  (`advanced-systems.ts:727-729,858-862`) and rejected later by the options
  invariant (`invariants-advanced-systems.ts:578-610`); `settle_option` uses
  `positions.find` (`:896-898`). New.

Corrected: none. Invalidated: none.

Not re-verified: runtime dispatcher behaviour, Night mark-to-market and margin
calls, 365-day economics, terminal NAV/receivables. No `bun test`, harness,
provider or lat CLI was run.

Queries used: grep for `floorPriceCentsPerUnit`, `underlyingCropId|physical|hedge`
in `options.ts`; grep for `expires|floorPrice|underlying|ALREADY_SETTLED|open_option|settle_option`
in `advanced-systems.ts`; grep for `open_option|positionId` in
`input-schema-fallbacks.ts`; direct reads of `engine/options.ts`,
`tools/registry/advanced-systems.ts`, `engine/state/invariants-advanced-systems.ts`.

Evidence classes: all enhancement claims source-verified; no new
committed-artifact, runtime-probed or historical claims. Setup unchanged:
seed 42, current ruleset, `standard diversified farm`, 365 days (runtime not
re-probed).
