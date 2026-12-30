# Stage 3 — Standing and effect (Executed gate)

Scope: `DEFAULT_REPUTATION_SCORE = 50`, `reputationBand`, `reputationPriceMultiplier`,
`reputationTermsMultiplier` and `adjustReputation` must change real price, terms or service
fees from `landlord-hansen`'s persisted standing — never from a caller label.

## Verdict

**Partially functional (source-verified).** The reputation primitives and the persistence
path are correct, and standing is read by the renewal rent multiplier, the renegotiation
pricing and the NAV bucket. But: (1) the primary path (day-185 renewal) skips the opening
lease (LHS-H2); (2) the renegotiation decision path is unreachable (LHS-C1); (3) new leases
are priced with no standing factor (LHS-H4); (4) `landlordReputationKey` falls back to the
first active lease for NAV (LHS-M1).

## Standing primitives (`src/farmbench/engine/reputation.ts`)

| Symbol | Value / behaviour | Class |
|---|---|---|
| `DEFAULT_REPUTATION_SCORE` | 50 | `source-verified` |
| `reputationBand` (93-101) | trusted ≥85, good ≥65, neutral ≥35, watch ≥15, else blacklisted | `source-verified` |
| `reputationPriceMultiplier` (103-107) | `0.95 + score/1000`, 0.95..1.05 | `source-verified` |
| `reputationTermsMultiplier` (109-113) | `0.9 + score/500`, 0.9..1.1 | `source-verified` |
| `reputationServiceFeeMultiplier` (117-121) | `2 − price`, neutral 1 | `source-verified` |
| `adjustReputation` (196-243) | clamps 0..100, writes `lastReason/year/day`; special-cases regulator | `source-verified` |
| `getCounterpartyReputation` (136-148) | reads `landlord` → `landlordReputationKey(state)` | `source-verified` |

## Where landlord standing is consumed (executed effects)

| Effect | Symbol | Live caller | Class |
|---|---|---|---|
| Renewal rent multiplier | `leaseRentMultiplier` (`lease-engine.ts:714-718`, `1.05 − score/1000`) via `leaseRenewalTerms` (`724-748`) | `renewLeasesOnNoticeDay` (called from `settlementSweepsNight`, `lending-night.ts:177` → `finance-system.ts:181`) | `source-verified` |
| Renewal failure band | `leaseRenewalTerms` renews only when `landlordScore >= 15` | same | `source-verified` |
| Rent renegotiation price | `renegotiateLeaseRent` (`lease-engine.ts:1031-1109`), `fair = current × cycle × (1 + (50 − score)/1000)`, floor 0.9×fair | `request_rent_renegotiation` (`land-auctions.ts:872`) and `decideRentRenegotiationForState` (`lease-engine.ts:1980`) | `source-verified` |
| Renewal standing delta | `landlordStandingDelta` (`lease-shared.ts:52-59`) ±1 at day 185 | `renewLeasesOnNoticeDay` (`lease-engine.ts:1669-1672`) | `source-verified` |
| Late-rent dock | `adjustReputation(..., -4, 'lease rent late')` once per lease/day | `leaseRentNight` (`obligations-night.ts:430-448`) | `source-verified` |
| Renegotiation delta | +1 accept / −2 refuse | `decideRentRenegotiationForState` (`lease-engine.ts:2011-2019`) | `source-verified` |
| Negotiation relationship score | `relationshipScore = getReputationScore(state, landlordReputationKey(state, subjectId))` | `open_negotiation` (`advanced-systems.ts:464-478`) | `source-verified` |
| NAV bucket | `landlordStandingCents = (score − 50) × 400` | `environmentalQualityBreakdown` (`scoring.ts:684-686`) | `source-verified` |
| New lease pricing | **not read** — `catalogLeaseRentPerAcreCents` ignores standing | `create_lease` | `source-verified` |

## Caller-forged standing

No tool accepts a score, band or multiplier. `open_negotiation` echoes a caller
`relationshipScore` in `ignoredArgs` (`advanced-systems.ts:486-494`) and derives
`relationshipScore` from state. `create_lease` rent is read from the catalog
(`catalogLeaseRentPerAcreCents`, clamped to `LEASE_RENT_PER_ACRE_BAND_CENTS`).

## Ledger / settlement

- Standing itself posts no ledger entry; the NAV bucket is a book-only quality overlay
  (`scoring.ts:1025`, haircut on the positive side in the forced basis).
- Rent cash posts through `leaseRentNight` on days 1 and 215 (`obligations-night.ts:406-470`);
  a shortfall books an uncovered obligation and docks standing −4 (once per lease/day via an
  application key).

## Findings

- **LHS-H1** (self-approved repeatable renegotiation), **LHS-H2** (opening lease skips
  renewal), **LHS-H3** (refused renewal cosmetic), **LHS-H4** (create_lease ignores
  standing), **LHS-M1** (first-active-lease key), **LHS-M5** (requested rent cap), **LHS-L1**
  (`adjustReputation('landlord')` not redirected). See
  [findings-and-fixes.md](findings-and-fixes.md).

