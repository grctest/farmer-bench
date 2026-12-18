# Stage 6 — NAV

Question: do credits enter NAV or remain off the balance sheet?

## What works

- **source-verified** `src/farmbench/engine/scoring.ts` prices the `ecosystemCredits` bucket with an
  explicit `basis` label and a registered producer seam (`NAV_BUCKET_PRODUCERS`, 193-244); the bucket
  is part of the NAV total (949-971) and is exposed by `get_nav_breakdown`
  (`src/farmbench/tools/registry/observability.ts:1399-1425`).
- **source-verified** forced liquidation applies a 50% haircut to the bucket
  (`FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits`, `scoring.ts:1054-1080`) while the holding basis is
  at par (1086-1108), so the mark is not a free full-value asset.
- **source-verified** settled records leave NAV: `ecosystemCreditsNavCents` excludes
  `ecosystemCreditsSettled` records and records whose settlement ledger once key exists
  (`ecosystem-markets.ts:747-766`), so the same credit is not counted twice (NAV then cash).

## Gaps

- Previous finding (F6) partially resolved:
  - **Resolved half:** both enrollment tools now require and post the registry fee before the record
    persists (`advanced-systems.ts:2134-2164`, `programs.ts:1651-1682`), so "no fee is guaranteed to
    have been paid" is no longer true.
  - **Still present:** `ecosystemNavCents` subtracts `registryFeeCents` from the credit value even
    though the fee already left cash at enrollment (`ecosystem-markets.ts:948-950`), so NAV counts
    the fee twice (`payment − fee` in the bucket, `−fee` in cash).
  - **Still present:** pending clawback liability is not netted into the bucket
    (`ecosystemPendingClawbackCents` is a readout only, `advanced-systems.ts:327-330`).
- New: the catalog-priced path is dead in production. `defaultPricers.ecosystemCredits` always
  supplies a value (`scoring.ts:303-310`), so the `ecosystemPrograms` branch at 820-822 is unreachable,
  and no production caller passes `ecosystemPrograms`. Scoring therefore uses
  `defaultEcosystemCreditsCents`'s fallback, which reads `settlementQuoteCents − registryFeeCents` and
  tests the legacy note marker instead of `ecosystemCreditsSettled`/the ledger once key (285-299).
  `get_ecosystem_markets` values the same records from the catalog price
  (`advanced-systems.ts:319-331`), so the read tool and the scored NAV can disagree.
- New: the `ecosystemCreditsNavCents` alias is a second field carrying the same number
  (`scoring.ts:909`, `991`), and `reconcileNavBreakdown` guards the duplicate (1433-1438) rather than
  removing it.

## Fix

- Subtract pending clawback liability (or add a paired liability bucket) and stop subtracting the already-paid registry fee (or carry the fee as a prepaid asset until settlement).
- Thread the catalog programs into the production pricer (or delete the dead `ecosystemPrograms` knob) and make the fallback use the typed settlement marker plus the ledger once key.
- Collapse the alias into one field.

## Verdict

Credits do enter NAV with an explicit basis and a real forced haircut, but the bucket's liabilities and
fee accounting are wrong and its price authority is split from the read tool. **Gapped.**
