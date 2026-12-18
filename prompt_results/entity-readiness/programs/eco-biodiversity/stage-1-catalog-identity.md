# Stage 1: Catalog identity

Verdict: **Fully functional** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | Exactly one row `id: "eco-biodiversity"` with `kind: biodiversity`, `practice: habitat_strip`, `eligible_crop_ids: [corn, soybean, pumpkin, alfalfa]`, `contract_years: 5`, `measurement: remote_sensing`, `verification: third_party`, `permanence_years: 5`, `registry_fee_cents_per_acre: 400`, `credit_price_cents: 2200`, `credit_unit: "habitat-acre-year"` | `src/farmbench/catalog/data/ecosystem-markets/programs.json:41-57` | source-verified |
| Reachable | Catalog bundle loaded once via `loadEcosystemMarketCatalog`; `parseEcosystemMarketCatalog` enforces the schema and unique ids; tools resolve programs from `context.catalog.ecosystemMarkets.programs` by `programId` | `catalog/ecosystem-markets.ts:30-62`; `tools/registry/advanced-systems.ts:2055-2056`, `:2224-2227`; `tools/registry/programs.ts:1532-1537` | source-verified |
| Executed | Engine eligibility and enrollment read the resolved `EcosystemProgram`; no caller-supplied program object is accepted | `engine/ecosystem-markets.ts:143-154`, `:188-227` | source-verified |
| Effective | Rate for `biodiversity` is 1 credit per acre-year; unit is carried into the record as `creditUnit` and issuance uses `program.credit_unit` | `ecosystem-markets.ts:76-83`, `:214`, `:510` | source-verified |
| Observable and recoverable | `get_ecosystem_markets` publishes each record with `navCents` and `pendingClawbackCents`; a wrong `programId` returns `UNKNOWN_PROGRAM` | `advanced-systems.ts:307-350`, `:2057-2059` | source-verified |
| Settled and durable | Registry fee derives from the catalog `registry_fee_cents_per_acre`; no caller price key exists on either enrollment tool | `ecosystem-markets.ts:156-162`; `advanced-systems.ts:2134-2164`; `programs.ts:1651-1682` | source-verified |
| Repeatable and economical | Catalog is deep-frozen and hash-stamped; one bundle per run. **Economic viability not established** — no 365-day run was re-executed | `lat.md/catalog.md#Catalog bundle`; operator constraint (no probe) | source-verified / not re-probed |

## Complete trace

- **Public tool / action:** `get_ecosystem_markets` (domain `ecosystem_markets`, action `get_status`, phase `*`, `readOnly: true`, order 117). Status handler at `advanced-systems.ts:307-350`; `enroll_ecosystem_market` (order 123) and `verify_ecosystem_credits` (order 124) resolve the row at `:2055` / `:2224`.
- **Registration / availability:** single entry per name in `advancedSystemsToolEntries` (`advanced-systems.ts:3096-3099`); `TOOL_BY_NAME` throws on duplicates at module load (`tools/registry.ts:908-917`); no `placeholder: true` / `agentSafe: false` on these entries, so `isAgentAdmitted`/`providerVisibleTools` expose them (`registry.ts:962-969`). `availableToolsForState` applies phase plus optional `prerequisite`/`available` predicates (`registry.ts:1054-1088`); these entries declare none, so they are reachable in every phase for `*` tools (the season/cancel tools in `programs.ts` are `M/A/E`).
- **Handler → engine mutation:** read-only here; the row seeds all downstream fee, credit, unit and term values.
- **Scheduler / Night:** no mutation from the read path.
- **Persisted state / invariants:** `ecosystemMarkets.records` on `ExtendedFarmSystems` (`state/types.ts:531-532`); `assertEcosystemMarkets` / `assertEcosystemRecord` validate id, programId, fieldId, practice, status, acres, dates, unit, fee, term fields (`invariants-advanced-systems.ts:1009-1094`).
- **Observation / alert:** `get_ecosystem_markets` computes `navCents` and `pendingClawbackCents` from the same record and catalog program; contract-end deadlines are emitted per record (`observe-alerts.ts:1026-1043`).
- **Ledger / NAV settlement:** catalog price authority `ecosystemCreditPaymentCents` (`ecosystem-markets.ts:931-939`); NAV read `ecosystemCreditsNavCents` / `ecosystemNavCents` (`:747-766`, `:942-951`) and scoring fold (`scoring.ts:279-300`, `:820-825`).
- **Evidence class:** source-verified; the catalog row was read directly, no runtime probe.

## Notes

- A caller label cannot substitute for the row: only `programId` is accepted, and it is looked up in the loaded catalog.
- `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS.habitat_strip = ['plant', 'terminate']` (`catalog/ecosystem-markets.ts:20-26`) is the catalog-side evidence vocabulary; see stage 4 / F-10.

Findings: none for identity. Downstream defects are tracked in stages 3–5.
