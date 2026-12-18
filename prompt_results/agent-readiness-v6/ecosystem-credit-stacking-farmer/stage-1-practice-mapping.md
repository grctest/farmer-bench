# Stage 1 — Practice mapping

**Verdict: Fully functional** for the shipped catalog (one practice per program, distinct action sets). One latent fail-open helper drift remains (EC-04, Low).

## Intent from the design docs (source-verified)

`lat.md/marketing-channels.md#Ecosystem markets` states that eligibility requires "the program's exact practice and crop id", that rates are 0.35 carbon / 12 water-quality / 1 biodiversity / 8 nitrogen credits per acre-year, and that the catalog term can be shortened to one year so settlement is reachable in a season. `lat.md/lat.md` lists marketing channels (incl. ecosystem) as a scored lens; `lat.md/enterprise-economics.md#Ancillary income` is the off-farm cash authority but is not the credit payment path.

## Evidence matrix

| Item | Public tool / action + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Catalog programs | none (catalog read) | `context.catalog.ecosystemMarkets.programs`, loaded once | `loadEcosystemMarketCatalog` | none | — | `schema_version:1`, 3 rows | `get_ecosystem_markets` | — | `catalog/ecosystem-markets.ts#loadEcosystemMarketCatalog`, `catalog/data/ecosystem-markets/programs.json` | source-verified |
| Practice→actions map | none (catalog constant) | imported by engine | `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` | none | — | `cover_crop:['plant']`, `nutrient_management:['fertilize']`, `habitat_strip:['plant','terminate']` | indirectly via evidence | — | `catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` (L20-26) | source-verified |
| Eligibility gate | used by both enroll tools | engine helper, no tool of its own | `ecosystemPracticeEligible(program,cropId,practice)` | none | — | `program.practice===practice && eligible_crop_ids.includes(cropId)` | — | — | `ecosystem-markets.ts#ecosystemPracticeEligible` (L143-154) | source-verified |
| Credit units | used by verify/settle | engine helper | `ecosystemCreditUnits(program,acres,years,uncertaintyPct)` | none | — | rate table `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (L76-83) | — | feeds quote/NAV | `ecosystem-markets.ts#ecosystemCreditUnits` (L165-185) | source-verified |
| Enrollment record | `enroll_ecosystem_market` (annual, order 123), `enroll_ecosystem_market_season` (order 24.4) | both phase `*` / `M/A/E`, both provider-visible; distinct names, single registry entry each | both call `ecosystemEnrollmentRecord` / `...ForSeason` | appends record; posts registry fee | — | `ecosystemMarkets.records[]`; `assertEcosystemMarkets` | result `record` | fee: debit `professional_fees`, credit `cash` | `ecosystem-markets.ts#ecosystemEnrollmentRecord` (L188-227), `#ecosystemEnrollmentRecordForSeason` (L522-529) | source-verified |

## Full trace

- **Three programs, three distinct practices.** `programs.json` loads `eco-carbon-cover` (`carbon`, `cover_crop`), `eco-water-quality` (`water_quality`, `nutrient_management`), `eco-biodiversity` (`biodiversity`, `habitat_strip`). The catalog loader rejects duplicate ids (`catalog/ecosystem-markets.ts:53-61`). All three load; there is no shadow/placeholder registration.
- **One action cannot claim three credits.** `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` maps each practice to a distinct set: `['plant']`, `['fertilize']`, `['plant','terminate']`. This is the F101-01 remediation; confirmed present at the current catalog symbol (source-verified). A single filed `plant` row cannot satisfy the water-quality (`fertilize`) or full habitat (`plant`+`terminate`) claim.
- **Eligibility is state/catalog-bound at enrollment.** `ecosystemEnrollmentRecord` calls `ecosystemPracticeEligible` at L191 and throws `RangeError` on a practice/crop mismatch; both enroll handlers convert that to `VALIDATION_ERROR` (`advanced-systems.ts:2127-2133`, `programs.ts:1644-1650`). A caller cannot enroll `cover_crop` under the biodiversity program.
- **Rate authority** is the engine table at L76-83; `ecosystemCreditUnits` validates years>0 and uncertainty in [0,100] (L171-180). The `nitrogen` rate (8) has no catalog row in `programs.json` — unreachable but harmless (Low, folded into EC-04's helper-drift note rather than a separate finding).
- **Enrollment is provider-visible.** `providerVisibleTools()` (`tools/registry.ts:968`) filters only `placeholder`/`agentSafe`; neither enroll tool sets either flag. `availableToolsForState` (L1054) applies `prerequisite` and `available` predicates; neither enroll tool declares one, and `ecosystem_markets` is not in `activeDomains` (`engine/active-domains.ts:11-35`), so the strategies' tools are present from the opening. `TOOL_BY_NAME` throws on a duplicate name at construction, so the two enroll names cannot shadow each other.

## Gate assessment

- **Exposed:** pass — exactly one registry entry per name, correct domains (`programs` season, `ecosystem_markets` annual), provider-visible, schemas admit the handler args (`recordId` is present in the committed arg-key table for settle/cancel; see `findings-and-fixes.md` "Resolved").
- **Reachable:** pass for mapping — no hidden state gate blocks enrollment.
- **Effective:** pass — distinct action sets plus the exact-practice check prevent one action earning three credits.
- **Observable:** partial — the mapping is not surfaced in the ecosystem observation slice; the agent must infer required actions from the catalog/audit docs (see EC-06 for the adjacent readiness drift).

## Related open finding

EC-04 (Low): `requiredActionsForPractice` (`ecosystem-markets.ts#requiredActionsForPractice`, L266-276) still falls back to keyword rules ending in `['plant']` for a practice id absent from `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`. Under the shipped catalog this path is latent (enrollment's exact-practice check admits only the three mapped practices), but the helper is fail-open if a new program/practice is added without updating the catalog map. See `findings-and-fixes.md`.

**Evidence class:** all rows source-verified; no runtime probe.
