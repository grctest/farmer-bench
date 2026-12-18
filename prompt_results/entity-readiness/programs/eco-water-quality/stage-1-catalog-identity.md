# Stage 1: Catalog identity — `eco-water-quality`

Verdict: **Fully functional** · Evidence class: **source-verified** (runtime not re-probed).

The question: does the `eco-water-quality` row load from the catalog with practice `nutrient_management`, eligible crops, `soil_test` measurement, `registry` verification, a three-year contract and `lb-N-reduced` unit, such that a caller label cannot substitute for the row?

## Evidence matrix

| Gate | Status | Evidence (current source) | Exact symbol | Class |
|---|---|---|---|---|
| Exposed — exactly one row | Pass | `programs[1]` has `id: "eco-water-quality"`, `kind: water_quality`, `practice: nutrient_management`, `eligible_crop_ids: [corn, soybean, winter_wheat, oats]`, `contract_years: 3`, `measurement: soil_test`, `verification: registry`, `permanence_years: 3`, `registry_fee_cents_per_acre: 250`, `credit_price_cents: 900`, `credit_unit: "lb-N-reduced"` | `src/farmbench/catalog/data/ecosystem-markets/programs.json:22-39` | source-verified |
| Exposed — schema admits row | Pass | TypeBox `EcosystemProgramSchema` requires all above fields and forbids extras; catalog schema requires ≥1 program; loader rejects duplicate ids and crop ids not in the crop catalog | `catalog/schemas.ts:1310-1360`; `catalog/ecosystem-markets.ts:39-63`; `catalog/loader.ts:493`, `:827-842` | source-verified |
| Exposed — distinct from carbon row | Pass | `eco-carbon-cover` is a separate row (`kind: carbon`, `practice: cover_crop`, `tCO2e`, 1800c, 5/10 years); enrollment resolves the row by `programId` lookup, never by caller label | `programs.json:4-21`; `advanced-systems.ts:2054-2059`, `programs.ts:1531-1539` | source-verified |
| Reachable — catalog on tool context | Pass | Dispatcher builds the tool context with `catalog: session.run.catalog`; program lookups in both enrollment tools, verify and settle read `context.catalog.ecosystemMarkets.programs` | `runner/dispatcher.ts:1538`; `advanced-systems.ts:318, 2055, 2224, 2336`; `programs.ts:1532, 1734` | source-verified |
| Executed — row is live authority | Pass | `ecosystemPracticeEligible` compares caller `practice`/`cropId` to `program.practice`/`program.eligible_crop_ids`; fee, credits and price all derive from the same `program` object | `ecosystem-markets.ts:143-154, :157-162, :165-185, :930-939` | source-verified |
| Effective — row identity persisted | Pass | `ecosystemEnrollmentRecord` copies `program.id` into `programId`, `program.credit_unit` into `creditUnit`, and computes `registryFeeCents` from the row | `ecosystem-markets.ts:188-226` | source-verified |
| Observable | Partial | `get_ecosystem_markets` returns records with `navCents`/`pendingClawbackCents` but does **not** enumerate catalog programs/rates; `eco-water-quality` is not discoverable from this tool (see F-06) | `advanced-systems.ts:307-349` | source-verified |
| Settled / durable | Pass | Settlement prices from the resolved catalog row (`ecosystemSettlementCents(record, program)`), not a caller field | `advanced-systems.ts:2351`; `ecosystem-markets.ts:416-427` | source-verified |
| Repeatable | Pass | Catalog is a validated, hashed bundle; replay pins the catalog hash | `catalog/loader.ts`; `runner/dispatcher.ts:394-403` | source-verified |

## Complete trace

- **Public tool / action and exact schema:** read of the catalog row is indirect — `get_ecosystem_markets` (order 117, domain `ecosystem_markets`, action `get_status`, phase `*`, `readOnly: true`, no declared `inputSchema`; provider schema falls back to the common read keys) resolves each record's `programId` against `context.catalog.ecosystemMarkets.programs` (`advanced-systems.ts:307-349`). Enrollment tools accept `programId` and resolve it against that same array (`advanced-systems.ts:2054-2059`; `programs.ts:1531-1539`).
- **Registration and availability predicate:** one registry entry per tool name; `TOOL_BY_NAME` throws on duplicates at module load, and `providerVisibleTools()` filters only `placeholder`/`agentSafe` (`tools/registry.ts:962-970`). These entries set neither `placeholder: true`, `agentSafe: false`, nor a `prerequisite`, so `availableToolsForState` admits them in all phases (advanced) or `M/A/E` (season/cancel) (`registry.ts:1054-1088`). No shadow registration exists.
- **Handler:** as above; program identity comes from the catalog lookup only.
- **Engine mutation:** none at this stage; the row is read-only catalog data.
- **Scheduler / Night caller:** none for the row itself; the Night ecosystem pass consumes records whose `programId` points at it (`compliance.ts:321` → `ecosystem-markets.ts#expireEcosystemRecordsForState`).
- **Persisted state and invariants:** `EcosystemMarketRecordState.programId`, `creditUnit`, `registryFeeCents`, `contractYears`, `termYears`, `permanenceYears` are validated by `assertEcosystemRecord` (`invariants-advanced-systems.ts:1037-1094`); `assertEcosystemMarkets` enforces unique ids and the `nextRecordSequence` high-water mark (`:1009-1035`).
- **Observation / alert:** records are published by `get_ecosystem_markets`; the `sell_ecosystem_credits` profit lever names the settle tool once a verified record exists (`profit-opportunities.ts:360-363, :646-650`). No alert enumerates the program catalog.
- **Ledger and NAV settlement:** registry fee posts `professional_fees`/`cash` at enrollment; verified unsettled credit value reaches NAV through `ecosystemCreditsNavCents` (`scoring.ts:279-300`).
- **Repeatability / economics:** row is deterministic under the validated catalog bundle; the 12-units/acre-year rate and 900c price are catalog/engine constants (`ecosystem-markets.ts:76-83`, `programs.json:33`), not caller values.

## Findings

- **F-06 (Low)** — program enumeration/discoverability: no public read tool lists the ecosystem program ids, rates, term or fee, and the row's `verification: "registry"` attribute has no live reader. See `findings-and-fixes.md`.
- No catalog-identity defect: a caller label (`practice`, `cropId`, `programId` free text) cannot create or substitute a program row; resolution is by catalog lookup.

## Resolved since prior audit

- Prior audit's catalog-identity stage passed on the same row; nothing to close. The `termYears` field and `ecosystemEnrollmentTermYears` helper (`ecosystem-markets.ts:27-28, :229-234`) are new published-variable additions that do not change row identity.
