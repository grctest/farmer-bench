# Findings and fixes - contract and derivatives marketer

All source-verified against current `src/farmbench`. Fixed setup: seed 42,
ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days. Runtime not
re-probed. Counts: Critical 0, High 0, Medium 1, Low 1.

## Medium

### M35-R1 - No physical-grain hedge constraint is enforced on options or futures (V35-02)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/advanced-systems.ts:845-1030`
  (`open_option`), `:1142-1300` (`settle_option`),
  `src/farmbench/engine/options.ts:140-330`; futures opening in
  `src/farmbench/tools/registry/markets.ts`; margin in
  `src/farmbench/engine/market-system.ts:1263-1410`.
- **Why:** neither opening nor settlement checks that the position is backed
  by owned physical grain (grep `hedge` finds no such gate). The persona
  constraint "options as a pure hedge" is intent only, so speculative and
  hedging positions are indistinguishable. Economically zero-sum with real
  margin, so not a mint, but the advertised constraint is dead.
- **Fix:** record a hedge purpose and validate coverage at open - e.g.
  require an unhedged inventory/standing-contract quantity for the same crop at
  least the position size before allowing a `hedge: true` position (and reject
  or label naked positions as speculation with a higher margin rate).
- **Positive regression:** a 5,000 bu corn put opened against 6,000 bu of stored
  corn succeeds and is tagged `hedged`; the same put with no grain is refused
  or charged the speculative margin.
- **Negative regression:** settling a hedged option releases margin exactly
  once and does not credit phantom grain.

## Low

### M35-R2 - Rolling a forward contract defaults the new delivery day to today

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/advanced-systems.ts:1404-1425`.
- **Why:** `deliveryDay` is read with `numberArg(input, 'deliveryDay',
  state.clock.day)` and there is no requirement that the new delivery is later
  than the old one. An omitted argument re-dates the contract to today (or
  earlier than the original), which can make it immediately due rather than
  rolled.
- **Fix:** require `deliveryDay` and validate it is after the contract's
  current `deliveryYearIndex`/`deliveryDay`; return `VALIDATION_ERROR` with the
  current window otherwise.
- **Positive regression:** rolling to a later day moves the contract and keeps
  the fee/price spread; rolling without a day is refused.
- **Negative regression:** rolling to the same or an earlier day is refused and
  the contract is unchanged.

## Not findings (checked and refuted)

- V35-01 - option settlement cannot repeat (`ALREADY_SETTLED`), fees are
  once-keyed, and futures margin deposits are cash-funded and floor-checked
  (`advanced-systems.ts:1178-1290`, `market-system.ts:1263-1330`).
- Caller underlying price/exercise ignored (`advanced-systems.ts:1195-1210`).
- Forward/basis/floor clamped to published bands with disclosure
  (`marketing-contracts.ts:575-600`).
- Roll/cancel fee overrides clamped to bands
  (`marketing-contracts.ts:1539-1650`).
- Force-majeure relief requires evidence (`marketing-contracts.ts:1665-1680`).
