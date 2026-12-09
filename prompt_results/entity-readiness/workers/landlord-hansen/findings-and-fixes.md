# Findings and fixes: landlord-hansen

No Critical or High finding was established from source.

## LH-01 (Medium) The trusted-tenant rent discount is unreachable within a 365-day season

- **Evidence class:** source-verified arithmetic.
- **Evidence:** the discount requires `landlord.score >= 65` (`src/farmbench/tools/registry/community.ts:1663-1669`). The opening score is 50 (`src/farmbench/engine/scenario.ts:806-810`, `src/farmbench/engine/reputation.ts:71`). Positive writers are +1 at annual renewal (`src/farmbench/engine/lease-shared.ts:52-59`; `src/farmbench/engine/lease-engine.ts:1424-1429`) and +1 on an accepted renegotiation (`src/farmbench/engine/lease-engine.ts:1752-1754`). Late rent is −4 per installment (`src/farmbench/engine/finance/obligations-night.ts:363-382`), and renewal terms also read the score (`src/farmbench/engine/lease-engine.ts:696-715`).
- **Why it matters:** an agent cannot experience the advertised positive side of the relationship in one season, so the standing→terms loop is effectively one-way (punishment only).
- **Exact fix:** lower the discount threshold or add bounded positive events (timely installment +1, early notice +1), and cap per-season gains.
- **Positive regression:** a season of on-time rent and timely notice raises the score enough to unlock a non-zero `discountPct`.
- **Negative regression:** a late installment still docks exactly 4 once per due day.
- Re-verified: `community.ts:1663-1669`; `scenario.ts:806-810`; `lease-engine.ts:1391-1444,1752-1754` - 50 + 1 (renewal) + 1 (accepted renegotiation) = 52 < 65, so the discount is still unreachable in one season (source-verified).

## LH-02 (Low) `landlordReputationKey` with no lease may price a terminated or non-representative agreement

- **Evidence class:** source-verified.
- **Evidence:** the no-lease branch returns `agreements[0]?.landlordId` (`src/farmbench/engine/reputation.ts:178-183`), used by NAV (`src/farmbench/engine/scoring.ts:451`); it does not skip terminated leases or consider multiple lessors.
- **Why it matters:** NAV and `get_reputation('landlord')` can price a lease that no longer exists, or miss other active lessors.
- **Exact fix:** resolve over active agreements (or sum per active lessor) and fall back to `COUNTERPARTY.landlord` only when none is active.
- **Positive regression:** a terminated first lease and an active second lease price the active lessor.
- **Negative regression:** with one active lease the resolved key is unchanged.
- Re-verified: `reputation.ts:173-186`; `scoring.ts:449-454` (source-verified).

## LH-03 (Low) No landlord-specific observation view

- **Evidence class:** source-verified.
- **Evidence:** only the generic `reputation` list (`src/farmbench/engine/observe-views.ts:3699-3708`) and lease alerts (`src/farmbench/engine/observe-alerts.ts:681-699`) expose the relationship; `regulatorStandingView` (`src/farmbench/engine/reputation.ts:461-480`) has no landlord analogue.
- **Why it matters:** the agent sees a score but not the band's consequence or the next tool for rent relief.
- **Exact fix:** add `landlordStandingView` returning score, band, discount threshold, pending request and next enabling tool, and attach it to the observation tail.
- **Positive regression:** with a pending renegotiation the view names `decide_rent_renegotiation`.
- **Negative regression:** with no lease it returns the neutral fallback without throwing.
- Re-verified: no `landlordStandingView|landlordStatus|get_landlord|landlordView` exists in `src/farmbench`; `observe-views.ts:3699-3708`; `observe-alerts.ts:681-699` (source-verified).

## LH-04 (Low, corrected) No single landlord-standing writer

- **Evidence class:** source-verified.
- **Evidence:** direct `adjustReputation` calls at `src/farmbench/engine/lease-engine.ts:1429`, `:1753`; `src/farmbench/engine/finance/obligations-night.ts:368-376`; `src/farmbench/tools/registry/land-auctions.ts:650-665`; `src/farmbench/tools/registry/advanced-systems.ts:400-410`.
- **Why it matters:** unlike `recordProcessorStanding` (`src/farmbench/engine/reputation.ts:312-318`), a key change or extra bookkeeping must be repeated in five places.
- **Exact fix:** add `recordLandlordStanding(state, delta, reason, leaseId?)` that resolves the key and delegates to `adjustReputation`.
- **Positive regression:** every landlord delta goes through one function and appears under `landlord-hansen`.
- **Negative regression:** the late-rent idempotency key still prevents a double dock.
- **Correction (enhancement pass):** there are **three** direct landlord-standing writers, not five: `lease-engine.ts:1429`, `:1753` and `obligations-night.ts:368-376`. `land-auctions.ts:650-665` and `advanced-systems.ts:400-410` only *read* the standing (`landlordReputationKey` + `getReputationScore`); `grep "adjustReputation" src/farmbench/tools` finds no writer in the registry. The conclusion (no single writer authority) stands. Re-verified (source-verified).

---

## New findings (enhancement pass)

## NEW-01 (Medium) Renewal standing delta is a cash-solvency proxy, not rent-payment conduct

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `renewLeasesOnNoticeDay` calls `landlordStandingDelta(next.finance.cashCents >= 0, !agreement.terminated)` (`src/farmbench/engine/lease-engine.ts:1424-1429`). Terminated leases are skipped at `:1405-1406`, so the second argument is always `true`; the result is `+1` whenever cash is non-negative and `0` otherwise, never `-1` (`src/farmbench/engine/lease-shared.ts:52-59`). Real rent shortfalls post a payable and dock `-4` in the Night rent pass (`src/farmbench/engine/finance/obligations-night.ts:352-418`).
- **Why it matters:** the named lessor's standing at renewal follows the day-185 cash balance rather than the tenant's payment record. A tenant who short-paid both installments but holds non-negative cash still earns the `+1`; a tenant with a temporary negative balance but clean rent gets nothing. The documented `-1` branch of `landlordStandingDelta` is unreachable at renewal, and the same wrong signal feeds `leaseRenewalTerms` and the NAV standing term.
- **Exact fix:** compute `paidOnTime` from the absence of uncovered `lease_rent:<leaseId>:<day>` obligations/payables for that lease (or call `landlordStandingDelta` from the rent pass where the shortfall is known) and pass a real obligations flag rather than `!terminated`.
- **Regression scenarios:**
  - *Positive:* an unpaid installment yields `0` or `-1` at renewal even while cash is positive.
  - *Negative:* a clean lease with both installments paid on time still yields `+1`.
- **Cross-report note:** `landlord` NEW-01 records the same shared defect; this entry is canonical, fix once in `lease-engine.ts`.

## NEW-02 (Low) CRP enrollment treats an active lease as landlord consent and never applies the standing delta

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `enroll_crp` accepts a leased parcel when an active `leaseId` exists (`src/farmbench/tools/registry/leases.ts:1989-1990`), stamps a `conservationRestriction` with a 25,000c clawback onto the lease (`:2064-2082`), and returns `crpEnrollmentEffects(...)` only as response data (`:2089-2094`). The effects rule returns `landlordStandingDelta: -1` when rented without consent (`src/farmbench/engine/programs.ts:753-758`), but the handler passes `signedLease !== undefined` as `landlordConsented`, so that branch is unreachable through the tool, and no `adjustReputation` call applies it anyway.
- **Why it matters:** a tenant can encumber the lessor's parcel with a conservation restriction and clawback without any explicit lessor consent state, and the reported standing consequence is advisory-only - the agent is told a delta that never reaches the reputation graph.
- **Exact fix:** gate enrollment on an explicit persisted lessor-consent marker (or a negotiation outcome) and route any consent-related delta through a single `recordLandlordStanding` writer; if consent is implied by the lease, document that and drop the unused `landlordConsented` parameter.
- **Regression scenarios:**
  - *Positive:* a leased parcel without a consent marker is refused with a specific code and no conservation restriction is recorded.
  - *Negative:* with consent, the restriction is recorded and standing changes exactly once (or not at all if consent implies no penalty).

## Fix assessments (enhancement pass)

- LH-01: Valid as written with its existing cap; use once-keys and per-season caps so positive
  events cannot be farmed (compare the input-supplier place/cancel mint, input-supplier NEW-01).
- LH-02: Valid as written for the single-key fallback; summing per lessor would require NAV to
  price multiple keys, so resolving the first active agreement is the lower-risk fix.
- LH-03: Valid as written.
- LH-04: Valid as written; a `recordLandlordStanding` writer also gives NEW-02 a place to apply
  its delta.
- NEW-01: Valid as written.
- NEW-02: Valid as written; if the lease is treated as consent, remove the dead `landlordConsented`
  branch instead of leaving a reported-but-unapplied delta.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| LH-01 | Confirmed (Medium) - arithmetic re-derived, 52 < 65 |
| LH-02 | Confirmed (Low) - `reputation.ts:173-186`; `scoring.ts:451` |
| LH-03 | Confirmed (Low) - no landlord-specific view exists |
| LH-04 | Corrected (Low) - three direct writers, two cited sites are readers |
| NEW-01 | New (Medium) - renewal standing delta proxy (canonical) |
| NEW-02 | New (Low) - CRP consent inferred and delta unapplied |

Counts: **confirmed 3 / corrected 1 / invalidated 0 / new 2**. Runtime not re-probed; all
dispositions are source-verified.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
