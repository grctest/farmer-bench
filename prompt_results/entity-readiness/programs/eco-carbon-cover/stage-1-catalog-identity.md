# Stage 1: Catalog identity — `eco-carbon-cover`

Verdict: **Pass (source-verified)** · Runtime behaviour **not re-probed**.

The question is whether the catalog terms load and `ecosystemPracticeEligible` accepts only the covered practice/crop, rejecting a caller label.

## Complete trace

- **Public tool / schema.** `get_ecosystem_markets` (`src/farmbench/tools/registry/advanced-systems.ts#ecosystemTool`, order 117, name at `:310`, domain `ecosystem_markets`, action `get_status`, phase `'*'`, `readOnly: true`, description at `:315-316`). Its provider schema is generated from the fallback key table (`src/farmbench/tools/input-schema-fallbacks.json` → `get_ecosystem_markets`); no hand-written schema, no caller money or identity arguments. Handler reads `context.catalog.ecosystemMarkets.programs` and state records (`:318-332`).
- **Registration / availability.** Included once in `advancedSystemsToolEntries` (`advanced-systems.ts:3096`) → `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `:844-905`, duplicate names throw at `:908-917`), admitted by `isAgentAdmitted` / `providerVisibleTools` (`:962-970`) and `availableToolsForState` (`:1054-1088`). No `prerequisite`, `placeholder` or `agentSafe: false` on this entry, so the opening-state agent can call it in every phase.
- **Loader / validation.** `src/farmbench/catalog/data/ecosystem-markets/programs.json:5-20` carries `id: "eco-carbon-cover"`, `kind: "carbon"`, `practice: "cover_crop"`, `eligible_crop_ids: ["corn","soybean","winter_wheat"]`, `contract_years: 5`, `measurement: "model"`, `permanence_years: 10`, `registry_fee_cents_per_acre: 350`, `credit_price_cents: 1800`, `credit_unit: "tCO2e"`, provenance `estimate/low`. Loaded by `src/farmbench/catalog/ecosystem-markets.ts#loadEcosystemMarketCatalog` (`:30-36`) and validated by `parseEcosystemMarketCatalog` (`:39-63`, unique ids); bundle assembly rechecks eligible crops against `CROP_IDS` (`lat.md/catalog-loaders.md` and `src/farmbench/catalog/loader.ts#buildCatalogBundle`).
- **Eligibility gate.** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` (`:143-154`) requires `program.practice === practice` AND `program.eligible_crop_ids.includes(cropId)`. It is called by `ecosystemEnrollmentRecord` (`:191-195`), which throws `RangeError` on mismatch. Caller-supplied `practice`/`cropId` are checked against catalog truth, never trusted as a label.
- **Practice evidence vocabulary.** `src/farmbench/catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` (`:20-26`) maps `cover_crop → ['plant']`, used by `requiredActionsForPractice` (`ecosystem-markets.ts:266-276`).
- **Engine mutation / settlement / NAV.** None at this stage; catalog load is read-only before `createRun` (`lat.md/catalog#Catalog bundle`).
- **Observation.** `get_ecosystem_markets` returns the program-scoped records with `navCents` and `pendingClawbackCents` (`:319-346`); with no records it returns empty `records` and zero totals, which is honest for a fresh farm.
- **Invariants.** Program ids are unique at parse time; no record seam is created yet, so `assertEcosystemMarkets` (`src/farmbench/engine/state/invariants-advanced-systems.ts#assertEcosystemMarkets`, `:1009-1035`) is a no-op until enrollment.

## Evidence matrix

| Gate | What current source shows | Symbol | Evidence class |
|---|---|---|---|
| Exposed | Exactly one `get_ecosystem_markets` entry, phase `'*'`, read-only, provider-visible | `advanced-systems.ts:307-350`, `:3096`; `registry.ts:962-970` | source-verified |
| Reachable | No prerequisite/domain/cash gate on the read tool; catalog available from bundle | `registry.ts:1054-1088`; `catalog/ecosystem-markets.ts:30-63` | source-verified |
| Executed | Handler projects catalog programs and state records; no mutation | `advanced-systems.ts:317-348` | source-verified |
| Effective | Terms are the published ones (0.35 rate, 1,800 c price, 350 c fee, 10-year permanence) | `catalog/data/ecosystem-markets/programs.json:5-20` | source-verified |
| Observable | Totals and per-record `navCents`/`pendingClawbackCents` disclosed | `advanced-systems.ts:319-346` | source-verified |
| Settled / durable | No posting at identity stage; catalog hash pins data | `lat.md/catalog#Catalog bundle` | source-verified |
| Repeatable | Eligibility is a pure function of `program.practice` + crop id; a wrong label throws before any state change | `ecosystem-markets.ts:143-154`, `:191-195` | source-verified |

## Notes

- A caller label such as `practice: "cover_crop_wrong"` or an ineligible crop cannot pass: both enrollment tools route through `ecosystemEnrollmentRecord`/`ecosystemEnrollmentRecordForSeason`, which call the gate. The season tool additionally runs `ecosystemFieldPracticeEligible` first but still throws on a wrong label (caught as `VALIDATION_ERROR`).
- No finding at this stage. Prior audit's stage-1 "Pass" finding is unchanged but re-derived from current source, not carried over.
