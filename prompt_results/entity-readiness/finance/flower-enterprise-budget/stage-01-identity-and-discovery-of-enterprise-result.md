# Stage 1 — Identity and discovery of the enterprise result

**Gate result:** Exposed ✗ · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (FBE-01, FBE-11).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. Runtime **not re-probed**; claims are **source-verified (S)** against current `src/` with **committed-artifact (CA)** intent from `lat.md/enterprise-economics.md`, `lat.md/scoring.md`.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `cropEconomicIndicators` computes gross/seed/N/variable/margin from a crop row | `catalog/economics.ts#cropEconomicIndicators:167-200` | source-verified | Exposed ✓ (generic) |
| `grossRevenueCentsPerAcre` requires matching yield/price units | `economics.ts#grossRevenueCentsPerAcre:61-80` | source-verified | Effective ✗ (no bunch unit) |
| `provenanceGaps` declares low-confidence fields | `economics.ts#provenanceGaps:203-216` | source-verified | Effective (no flower row) |
| No flower crop id in `CROP_IDS` | `catalog/schemas.ts#CROP_IDS:43-59` | source-verified | **Reachable ✗** (FBE-01) |
| No flower catalog row with bunch yield/price | `catalog/data/crops/` (15 files) | source-verified | Exposed ✗ |
| `get_crop_guide` publishes advisory economics only when a crop row resolves | `observability.ts#getCropGuide:1499-1524` | source-verified | Observable ✗ |
| Revenue/cost/margin are catalog-derived, not caller labels, for known crops | `economics.ts:61,89,123,167`; `lat.md/enterprise-economics.md:29` | source-verified (CA for doc) | Effective ✓ (generic) |
| Design docs contain no flower enterprise text | `lat.md/plan-prompts.md:41,55`; grep of `lat.md/*.md`/root docs | committed-artifact | CA (FBE-11) |

## Full trace

- **Public tool / action + schema.** `get_crop_guide` (`observe`, `*`, crop aliases) at `observability.ts#getCropGuide:1438`; `get_field_status` at `:399`. Registry path `tools/registry.ts:578,635,714,736,802`; dispatcher `runner/dispatcher.ts:832`, validation `runner/tool-validation.ts:39`, normalization `tools/registry-types.ts:325`.
- **Registration / availability predicate.** Both observation tools are reachable (`phase:'*'`), but no flower crop row resolves, so `advisoryEconomics` is `null`.
- **Handler.** `getCropGuide.invoke:1447-1547` calls `cropEconomicIndicators` (`economics.ts:167`) at `:1508-1512`; absent row → `null`.
- **Engine mutation.** None. Economics helpers are pure.
- **Scheduler / Night caller.** None at discovery; scoring runs in `tick.ts#CANONICAL_SYSTEM_ORDER:41`.
- **Persisted state and invariants.** Enterprise result is derived from ledger/inventory state; `assertStateInvariants:102`. No flower state.
- **Observation / alert.** No flower enterprise readout.
- **Ledger / NAV settlement.** `postLedgerEntry:141`, `computeNav:757`, `scoreFarmRun:968` are live but have no flower inputs.
- **Exact symbols.** `catalog/economics.ts:61,89,123,167,203`; `catalog/schemas.ts:43`; `catalog/data/crops/`; `observability.ts:1438,1499`; `registry.ts:578`.

## Defects

FBE-01 (Critical): no enterprise exists to compute. FBE-11 (Low, CA): docs omit the enterprise.
