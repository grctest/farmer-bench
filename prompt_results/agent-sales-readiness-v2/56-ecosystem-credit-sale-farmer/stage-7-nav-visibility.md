# Stage 7 — NAV visibility

## Scope

Is verified ecosystem-credit value scored in NAV through the `scoring.ts`
buckets, or is it invisible?

## Verdict: scored, not cosmetic

- `scoring.ts` declares `ecosystemCredits` and the alias
  `ecosystemCreditsNavCents` (lines 92-95), with basis labels (`NAV_BUCKET_BASES`
  at line 154) and a documented producer seam (`NAV_BUCKET_PRODUCERS` at line
  220).
- `defaultEcosystemCreditsCents` (`scoring.ts:303`) calls
  `ecosystemCreditsNavCents` (`ecosystem-markets.ts:882`) using the shipped
  catalog programmes, falling back to each record's persisted
  `settlementQuoteCents` when no catalog value resolves.
- `collectRawSums` reads the bucket into the raw sums (`scoring.ts:925`),
  `assembleNav` applies a haircut (`:1014`) and adds it to `total` (`:1074`),
  and exports it in `breakdown.ecosystemCredits` / `ecosystemCreditsNavCents`.
- The bucket is in `FORCED_LIQUIDATION_HAIRCUTS` at **0.5**
  (`scoring.ts:1181`) and at par in the holding basis (`:1213`).
- `terminalSettlementPayout` counts the liquidation bucket in the insolvency
  asset recovery (`scoring.ts:1860`).

## Probe evidence (seed 1)

- After verification (1.75 tCO2e, quote 3,150c):
  `holdingEcosystem: 3150`, `forcedEcosystem: 1575`.
- After manual settlement: `holdingEcosystem: 0`, `forcedEcosystem: 0`
  (cash now carries the same 3,150c).
- At the final season tick with an unsettled verified record:
  `navEcosystem: 3150` (valued, not lost).

## Gap: no read-side reconciliation of the bucket

The `get_ecosystem_markets` read reports per-record `navCents` and
`totalNavCents` using `ecosystemNavCents` (`advanced-systems.ts:339`), which
equals the scored bucket for a clean record, so a careful agent can reconcile
the number. That is consistent. No defect found here.

## Evidence

- `lat.md/scoring.md#NAV and outcomes#Optional NAV buckets and settlement posting`
- `lat.md/marketing-channels.md#Ecosystem markets`
- `src/farmbench/engine/scoring.ts:92-95`, `:154`, `:220`, `:303`, `:925`, `:1014`, `:1074`, `:1181`, `:1213`, `:1514`, `:1860`
- `src/farmbench/engine/ecosystem-markets.ts:882` (`ecosystemCreditsNavCents`), `:1085` (`ecosystemNavCents`)
- `runtime-probed`: `NAV_BREAKDOWN_BEFORE_SETTLE`, `NAV_BREAKDOWN_AFTER_SETTLE`, `AFTER_SEASON_LAST_TICK`
