# Stage 7 - NAV visibility

- Status: **works** - the credit is a scored NAV bucket in both bases. The helper the docs name (`ecosystemNavCents`) is not the production NAV authority.
- Evidence: source-verified; one pure-function probe.

## What works

- `ecosystemCredits` is a first-class `NavBreakdown` bucket: declared in the breakdown (`src/farmbench/engine/scoring.ts`, lines 85-87), given basis `'basis'` (`NAV_BUCKET_BASES`, line 141), a producer seam (`NAV_BUCKET_PRODUCERS`, lines 204-211), summed from the pricer (`defaultEcosystemCreditsCents`, lines 279-300; raw sum lines 820-822), assembled into the bucket (lines 908-909), included in the NAV total (line 967) and in `navAssetTotalCents` (lines 1379-1401), and published in both holding and forced bases with a 0.5 forced-liquidation haircut (lines 1070-1071, 1102-1103).
- `get_nav_breakdown` surfaces it (`src/farmbench/tools/registry/observability.ts`, line 1418).
- A settled record drops out of the bucket (`ecosystemNavCents` returns 0 for settled records, `ecosystem-markets.ts` lines 942-951; `ecosystemCreditsNavCents` also filters once keys, lines 747-766). Probe: `navUnsettled = 11,200`, `navSettled = 0`.

## What is broken or missing

1. **The named helper is not the production authority.** `ecosystemNavCents` only reaches NAV through `ecosystemCreditsNavCents(state, programs)`, which returns 0 when `programs` is empty because `programs.find(...)` never matches (`ecosystem-markets.ts` lines 751-765). No production caller supplies `AssetPricers.ecosystemPrograms` (declared `scoring.ts` line 271; the default pricer calls `defaultEcosystemCreditsCents(state)` without programs, line 309; every `scoreFarmRun`/`computeNav`/`computeDetailedNav` call site in `src` uses the default pricers - e.g. `src/farmbench/season/attempt.ts` line 632, `src/farmbench/engine/state/nav.ts` line 85, `observability.ts` line 1472). In production NAV is therefore priced by the quote fallback (`settlementQuoteCents - registryFeeCents`), not by `ecosystemNavCents`. A verified record without a quote (only possible from a crafted/legacy state today) is invisible to NAV.
2. **The registry fee is counted twice** (see stage 3): the fee was already expensed at enrollment, and `ecosystemNavCents` subtracts it from the asset again.
3. **The 0.5 forced-liquidation haircut is undocumented policy.** `FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits = 0.5` halves a programme claim that pays at par; the rationale exists nowhere in the docs I read (`lat.md/design-decisions.md` line 73 only lists it).
4. **No counterfactual lens prices this bucket.** The persona lens named `56-ecosystem-credit-sale-farmer` is wired to `verification.traceabilityCreditCents` (arms `verified-credit`/`unsold-credit`), not to ecosystem credits: `verificationLens` patches `extendedSystems.verification.traceabilityCreditCents` (`src/farmbench/runner/lifecycle-drivers-environmental.ts`, lines 649-666; persona at lines 1488-1495). The ecosystem-credit NAV bucket has no committed careful-versus-control evidence.

## Fix

- Pass the catalog programmes into NAV: supply `AssetPricers.ecosystemPrograms` at the real call sites (the facade/dispatcher already has `catalogSystemOptions`), so `ecosystemCreditsNavCents` is the live authority and records without a quote are still valued.
- Value the credit at gross or carry the fee as prepaid (stage 3).
- Document the forced haircut rationale (or align it with the programme's actual payout risk).
- Add an ecosystem-credit lens that verifies/settles a record and asserts the `ecosystemCredits` NAV delta, replacing the traceability proxy for persona 56.
