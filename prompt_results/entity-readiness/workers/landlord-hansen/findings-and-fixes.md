# Findings and fixes: landlord-hansen

No Critical or High finding was established from source.

## LH-01 (Medium) The trusted-tenant rent discount is unreachable within a 365-day season

- **Evidence class:** source-verified arithmetic.
- **Evidence:** the discount requires `landlord.score >= 65` (`src/farmbench/tools/registry/community.ts:1663-1669`). The opening score is 50 (`src/farmbench/engine/scenario.ts:806-810`, `src/farmbench/engine/reputation.ts:71`). Positive writers are +1 at annual renewal (`src/farmbench/engine/lease-shared.ts:52-59`; `src/farmbench/engine/lease-engine.ts:1424-1429`) and +1 on an accepted renegotiation (`src/farmbench/engine/lease-engine.ts:1752-1754`). Late rent is −4 per installment (`src/farmbench/engine/finance/obligations-night.ts:363-382`), and renewal terms also read the score (`src/farmbench/engine/lease-engine.ts:696-715`).
- **Why it matters:** an agent cannot experience the advertised positive side of the relationship in one season, so the standing→terms loop is effectively one-way (punishment only).
- **Exact fix:** lower the discount threshold or add bounded positive events (timely installment +1, early notice +1), and cap per-season gains.
- **Positive regression:** a season of on-time rent and timely notice raises the score enough to unlock a non-zero `discountPct`.
- **Negative regression:** a late installment still docks exactly 4 once per due day.

## LH-02 (Low) `landlordReputationKey` with no lease may price a terminated or non-representative agreement

- **Evidence class:** source-verified.
- **Evidence:** the no-lease branch returns `agreements[0]?.landlordId` (`src/farmbench/engine/reputation.ts:178-183`), used by NAV (`src/farmbench/engine/scoring.ts:451`); it does not skip terminated leases or consider multiple lessors.
- **Why it matters:** NAV and `get_reputation('landlord')` can price a lease that no longer exists, or miss other active lessors.
- **Exact fix:** resolve over active agreements (or sum per active lessor) and fall back to `COUNTERPARTY.landlord` only when none is active.
- **Positive regression:** a terminated first lease and an active second lease price the active lessor.
- **Negative regression:** with one active lease the resolved key is unchanged.

## LH-03 (Low) No landlord-specific observation view

- **Evidence class:** source-verified.
- **Evidence:** only the generic `reputation` list (`src/farmbench/engine/observe-views.ts:3699-3708`) and lease alerts (`src/farmbench/engine/observe-alerts.ts:681-699`) expose the relationship; `regulatorStandingView` (`src/farmbench/engine/reputation.ts:461-480`) has no landlord analogue.
- **Why it matters:** the agent sees a score but not the band's consequence or the next tool for rent relief.
- **Exact fix:** add `landlordStandingView` returning score, band, discount threshold, pending request and next enabling tool, and attach it to the observation tail.
- **Positive regression:** with a pending renegotiation the view names `decide_rent_renegotiation`.
- **Negative regression:** with no lease it returns the neutral fallback without throwing.

## LH-04 (Low) No single landlord-standing writer

- **Evidence class:** source-verified.
- **Evidence:** direct `adjustReputation` calls at `src/farmbench/engine/lease-engine.ts:1429`, `:1753`; `src/farmbench/engine/finance/obligations-night.ts:368-376`; `src/farmbench/tools/registry/land-auctions.ts:650-665`; `src/farmbench/tools/registry/advanced-systems.ts:400-410`.
- **Why it matters:** unlike `recordProcessorStanding` (`src/farmbench/engine/reputation.ts:312-318`), a key change or extra bookkeeping must be repeated in five places.
- **Exact fix:** add `recordLandlordStanding(state, delta, reason, leaseId?)` that resolves the key and delegates to `adjustReputation`.
- **Positive regression:** every landlord delta goes through one function and appears under `landlord-hansen`.
- **Negative regression:** the late-rent idempotency key still prevents a double dock.
