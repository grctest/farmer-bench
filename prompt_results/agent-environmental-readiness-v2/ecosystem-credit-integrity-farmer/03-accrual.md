# Stage 3 — Accrual

Question: do credits accrue and pay from real acres?

## What works

- **source-verified** `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` is published per kind (carbon 0.35,
  water_quality 12, biodiversity 1, nitrogen 8), `ecosystemCreditUnits` multiplies rate × acres ×
  years and applies the measurement-uncertainty haircut, and `ecosystemCreditPaymentCents` converts
  units to cash (`src/farmbench/engine/ecosystem-markets.ts:76-83`, `165-185`, `931-939`).
- **source-verified** the live verification path issues exactly one year of credits:
  `verifyEcosystemCreditsForYear` recomputes with `years = 1` (`ecosystem-markets.ts:535-626`,
  610-615), even on a multi-year catalog contract.
- **source-verified** every payment path is deduplicated by the same typed ledger once key
  `ecosystem:<field>:<year>`: explicit tool (`advanced-systems.ts:2347-2372`), expiry Night sweep
  (`ecosystem-markets.ts:868-883`), financial-lifecycle Night pass
  (`financial-lifecycle.ts:279-280`), with `postLedgerEntry` refusing a repeated key
  (`ledger.ts:169-174`).
- **source-verified** `ecosystemCreditsSettled` reads the typed year/day marker (with a legacy note
  mirror) and `ecosystemCreditsNavCents` excludes settled records, so a credit is not counted twice
  (NAV then cash) (`ecosystem-markets.ts:400-408`, `747-766`).

## Gaps

- New (N7): the per-acre rate table has no source-register row and no calibration band; the carbon
  credit price and registry fee are banded but the rate that multiplies them is not
  (the only reader in `src/` is `ecosystemCreditUnits`). Water-quality credits
  ($108/acre-year) dwarf carbon ($6.30) and biodiversity ($22). The `nitrogen` entry is unreachable:
  no catalog program has that kind (`src/farmbench/catalog/data/ecosystem-markets/programs.json`).
- New (N8): `measurementUncertaintyPct` is caller-declared at enrollment and reused at verification
  (`advanced-systems.ts:2117-2125`, `programs.ts:1636-1642`, `ecosystem-markets.ts:721`, `604-609`).
  The only engine-derived haircut is a flat 5% when a remote-sensing program has no imagery.
- Previous gap still present: accrual is a one-shot calculation at verification, not per-day accrual
  tied to stewardship during the year; a practice performed late earns the same as one performed early.
- New (N6/F6): the settlement amount differs by path. The financial-lifecycle pass prices at the
  current program (`financial-lifecycle.ts:261`), the expiry sweep and the explicit tool use the
  verification quote (`ecosystem-markets.ts:858`, `advanced-systems.ts:2351`), despite the shared-price
  comment at `ecosystem-markets.ts:410-415`.

## Fix

- Add a source-register constant and calibration band per credit kind; add a nitrogen program or drop
  the unreachable rate entry.
- Derive measurement uncertainty in the engine from persisted evidence (soil-test age/condition,
  imagery freshness) and ignore the caller value.
- Prorate units by practice-days inside the enrollment window if per-year timing should matter.
- Use one settlement price helper in all paths.

## Verdict

Accrual and payment are real and at-most-once, but the rate is uncalibrated and the quality haircut
is self-declared. **Gapped.**
