# Stage 2 — Terms

`SPECIALTY_PROGRAMME_TERMS` is not a dead copy: it is the live authority the sale tools read for programme ids, document lists, accepted seed SKUs and full contract text. What it does *not* supply is a numeric premium per programme — the entries carry prose `premiumText` only, and the settled cash premium is still taken from a caller argument clamped to a published maximum. An agent can learn the paperwork but cannot read an engine quote for "what this programme pays."

## What works

- The table is consumed at runtime: `specialtyProgrammeTerms` looks entries up (`src/farmbench/engine/specialty-contracts.ts:532-542`), and `markets-specialty.ts` uses it in `knownProgramme` (`:92-97`), `sign_specialty_contract` (`:299-301,341`), `file_specialty_document` (`:371-383`), `get_specialty_terms` (`:505-515`), the document gate (`:659-661`), `deriveIdentityRecord` via `specialtyIdentityGates`, and the response payload (`:1138-1145`). [[lat.md/catalog-domains]]
- Each programme publishes `documents`, `approvedSkuIds`, `premiumText`, `obligations` and `traps` as one contract-text object (`specialty-contracts.ts:335-346,430-529`); tests assert the shape (`tests/unit/engine/specialty-input-depth.test.ts:43-53`, `tests/unit/engine/agent-readiness-v2-crossfile.test.ts:232`).
- Engine-owned rates do exist for malting: `MALTING_PREMIUM_CENTS_PER_BU = 150`, `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40`, `MAX_IP_PREMIUM_CENTS_PER_BU = 500` (`src/farmbench/engine/market-sale-paths.ts:194-197`), and the IP failed-lot discount is the published 40c/bu (`specialty-contracts.ts:143-161`). [[lat.md/marketing-channels#Specialty contracts]]

## What is broken or missing for an AI agent

- **No catalogue premium rate.** `premiumText` is prose (`specialty-contracts.ts:441-442,464-465,509-510`), and `SpecialtyProgrammeTerms` has no numeric premium field (`:335-346`). The tool takes `ipPremiumCentsPerBu` from the caller and merely clamps it to 500c/bu (`markets-specialty.ts:787-797`). The published helper `ipPremiumCents` (`:58-69`) is reached only *inside* `identityPreservedSettlementCents` with that caller value (`specialty-contracts.ts:184-188`) — no live caller derives the premium from a programme row (F-06).
- **The premium cap is not a quote.** `MAX_IP_PREMIUM_CENTS_PER_BU` is a ceiling, not a market-derived price; a caller supplying 500c/bu on a conforming IP lot is paid $5/bu above the engine quote even though no catalogue or market signal supports that number (`markets-specialty.ts:809-820`; [[lat.md/validity#Calibration and performance]]).
- **Approved-SKU gating is data, not enforcement.** `isApprovedSeedSku` / `seedSkuGateMet` are consulted by the planting work-order path (`registry-work-order-planting.ts:497-514`), but the terms list's `documents` are the only thing the settlement document gate checks (F-04).

## How to fix

- Add a numeric `premiumCentsPerBu` (or a per-programme `premiumBand`) to `SpecialtyProgrammeTerms` and have `settle_specialty_contract` derive `ipPremiumCentsPerBu` from `terms` plus the engine market quote; keep the caller value only as an `ignoredArgs` hint.
- Publish the malting premium/feed discount constants through the same terms object so `premiumText`, `get_specialty_terms` and settlement cannot drift apart.
- Add a seeded assertion that a caller-supplied 500c/bu premium cannot change `payableCents` on a bound conforming contract.

## Evidence

Source-verified: `specialty-contracts.ts:58-69,143-161,184-188,335-346,430-542`; `markets-specialty.ts:92-97,299-301,341,371-383,505-515,659-661,787-820,1138-1145`; `market-sale-paths.ts:194-197`; `registry-work-order-planting.ts:497-514`. No live caller derives an IP premium from the terms table (Grep across `src/` and `tests/`). Runtime probe unavailable — see [stage-7-probe.md](stage-7-probe.md). Wiki links: [[lat.md/catalog-domains]], [[lat.md/marketing-channels#Specialty contracts]], [[lat.md/validity#Calibration and performance]].
