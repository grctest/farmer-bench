# Stage 8 — Profit, invariants and repeatability

Question: reconcile a fixed-seed year through 2,000,000¢ capital, 1,000,000¢ flat revenue and digestate value; repeat a second year to prove state and settlement history persist; report technical support and economics separately.

## Result

**Partially functional (source-verified).** The accounting, invariants and second-year repeat path are complete in source. The economics are a two-year (or longer) payback on the flat contract, and the digestate leg is a small net cost rather than a profit; `digesterNavDeltaCents()` advertises 0 instead of the true one-season delta (F-BG-01). **No fixed-seed runtime reconciliation was executed** — all numbers below are source arithmetic, not a probe.

## Technical support (source-verified)

- Full loop: build → settle (flat 1,000,000¢ + digestate lot) → apply digestate to soil → NAV/ledger → retire (decommission discharge) → repeat next year.
- State persistence: `extendedSystems.diversified.digesters[]`, `structures[]`, `inventory[]`, `ledger.postings[]`, `finance.cashCents`; `lastSettledYearIndex` survives ticks and phases (no clock reset on phase change).
- Invariants: `assertDiversifiedState` bounds digester id, install year/day (1..365), non-negative capital/revenue, non-negative liability, and `lastSettledYearIndex ≥ installedYearIndex`; the hub also checks ledger balance and `cash == finance.cashCents` (`invariants-extra.ts:355-389`; `state/invariants.ts`).
- Year boundary: `biogasSettlementOnceKey` includes `clock.yearIndex`; a second year's settlement is a new once key and a new digestate lot id, while the earlier year's lot stays in inventory until applied (no expiry).
- Repeatability: a second build in the same year is `ALREADY_BUILT`; after a retirement the collection empties and a rebuild is permitted on a later day (`nextDiversifiedAssetId` restarts at ordinal 1 per year, so a same-day retire/rebuild would collide on the lifecycle once key and return `ALREADY_BUILT`).

## Economic reconciliation (source arithmetic, 100 head)

| Leg | Cents | Source |
|---|---:|---|
| Capital (cash out) | −2,000,000 | `DIGESTER_CAPITAL_CENTS` (`diversified-enterprises.ts:315`) |
| Structure resale value (NAV asset) | +1,200,000 | 0.6 × capital (`diversified-enterprises.ts:298`, `1437-1443`) |
| Decommission liability (obligation) | −200,000 | 0.1 × capital (`diversified-enterprises.ts:300`, `1404-1422`) |
| Flat biogas revenue (per year) | +1,000,000 | `DIGESTER_ANNUAL_REVENUE_CENTS` (`diversified-enterprises.ts:316`) |
| Digestate production basis (cash out, inventory in) | −2,000 / +2,000 | 100 head × 10 kg × 2¢ |
| Digestate handling cost (cash out, no asset) | −1,000 | 100 head × 10 kg × 1¢ (`DIGESTATE_HANDLING_COST_CENTS_PER_KG`) |
| Digestate applied to soil (inventory written off) | −2,000 if fully applied | `applyDigestate` `consumedValueCents`, `diversified-enterprises.ts:1877-1903` |
| **One-season NAV change, all digestate applied** | **−3,000** | build −1,000,000 + settle +999,000 + apply −2,000 |
| **One-season NAV change, lot left in inventory** | **−1,000** | build −1,000,000 + settle +999,000 |
| **Advertised `digesterNavDeltaCents()`** | **0** | `diversified-enterprises.ts:1297-1306` |

**Payback:** 2,000,000¢ capital against 1,000,000¢/yr flat revenue is a **two-year payback** before the small digestate handling cost. In a single 365-day season the digester cannot repay its capital on the flat leg; the 1,200,000¢ resale structure and the 200,000¢ liability stay on the balance sheet, so a one-season comparison is −1,000,000¢ cash vs. +1,200,000¢ structure and −200,000¢ liability, i.e. −1,000,000¢ NAV until settlement.

**Economic result:** neutral-to-slightly-negative per season on the flat contract (handling cost), with a two-year capital payback. This is a property of the published constants, not a runtime observation, and it does not establish entity profitability for any seed.

## Technical vs economic separation

- **Technical support:** complete and reachable in source (registered, validated, persisted, invariant-checked, recoverable, repeatable).
- **Economic result:** two-year payback at the flat 1,000,000¢/yr; digestate is a net cost; advertised `navDeltaCents` is wrong (F-BG-01). No seed-specific profitability claim is made.

## Committed-artifact cross-check (not proof of today's runtime)

`tests/unit/engine/enh-energy-lifecycle.test.ts:314-345` asserts the once-per-year settlement and liability discharge; `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:232-260` asserts the round-trip and digestate idempotency. These are committed artifacts; they were not re-run.

No runtime probe was executed.