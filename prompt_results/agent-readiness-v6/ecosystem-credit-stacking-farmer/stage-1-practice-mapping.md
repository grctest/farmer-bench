# Stage 1 — Practice mapping

## Scope

All three credit programs load and `ecosystemPracticeEligible` maps each to a
distinct practice so one action cannot claim three credits.

## Verdict

**Fully functional at source level (with one Low mapping drift, F8).** Three
programs load; practices and eligible crops are distinct; the one-action
three-credit path is blocked by the stacking guard even though two programs
share the `plant` required action.

## Evidence matrix

| Gate | Public tool / action | Exact schema keys | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Source | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Program load | none (catalog) | n/a | `loader.ts` loads `ecosystemMarkets` | n/a | n/a | n/a | `catalog.ecosystemMarkets.programs` | `get_observation().catalogues.ecosystemPrograms` | n/a | `catalog/data/ecosystem-markets/programs.json`; `catalog/ecosystem-markets.ts#loadEcosystemMarketCatalog` | source-verified |
| Practice gate | `enroll_ecosystem_market` (`enroll`), `enroll_ecosystem_market_season` | `program_id`/`programId`, `field_id`, `crop_id`, `practice`, `acres` | registry 1 each; no `available`/`prerequisite`; phases `*` / `M/A/E` | `enrollEcosystemTool` (`advanced-systems.ts:2089`); `enroll_ecosystem_market_season` (`programs.ts:1518`) | `ecosystemEnrollmentRecord` calls `ecosystemPracticeEligible` (`ecosystem-markets.ts:143`) | n/a | `EcosystemMarketRecordState` stored in `state.ecosystemMarkets.records`; invariant `assertEcosystemRecord` (`invariants-advanced-systems.ts:1117`) | `get_ecosystem_markets`; observation `ecosystem` slice | registry fee `professional_fees`/`cash` | `ecosystem-markets.ts:143`, `:188`; `catalog/ecosystem-markets.ts:20` | source-verified |
| Single-action multi-claim guard | both enroll tools | same | same | both call `ecosystemEnrollmentGuards` (`advanced-systems.ts:2186`; `programs.ts:1591`) | `ecosystemStackingConflict` / `ecosystemEnrollmentDuplicate` (`ecosystem-markets.ts:398`, `:412`) | n/a | active record set | reject `PROGRAM_CONFLICT` / `ALREADY_ENROLLED` with `conflictingRecordId` | no fee on reject | `ecosystem-markets.ts:398–470` | source-verified |

## Full trace

1. **Exposure.** Three programs load from
   `src/farmbench/catalog/data/ecosystem-markets/programs.json`:
   - `eco-carbon-cover` → kind `carbon`, practice `cover_crop`, crops corn/soybean/winter_wheat,
     required actions `['plant']`;
   - `eco-water-quality` → kind `water_quality`, practice `nutrient_management`, crops
     corn/soybean/winter_wheat/oats, required actions `['fertilize']`;
   - `eco-biodiversity` → kind `biodiversity`, practice `habitat_strip`, crops
     corn/soybean/pumpkin/alfalfa, required actions `['plant']`.

   `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`
   (`src/farmbench/catalog/ecosystem-markets.ts:20`) is the single map.
2. **Eligibility.** `ecosystemPracticeEligible(program, cropId, practice)`
   (`ecosystem-markets.ts:143`) returns `program.practice === practice &&
   program.eligible_crop_ids.includes(cropId)`. Distinct practices (3 unique
   values) mean a single practice string cannot match more than one program.
3. **Mutation.** `ecosystemEnrollmentRecord` (`:188`) calls
   `ecosystemPracticeEligible` before constructing the record and throws
   `RangeError` on mismatch; both tool handlers catch and return `VALIDATION_ERROR`.
   `enroll_ecosystem_market_season` additionally calls
   `ecosystemFieldPracticeEligible` and refuses `FIELD_PRACTICE_INELIGIBLE` on
   any requirement failure; `enroll_ecosystem_market` reports non-field
   requirement failures as `pendingEvidence` and still enrolls (see F4/F10).
4. **Stacking.** Both entry points call `ecosystemEnrollmentGuards`
   (`:433`), which returns `ALREADY_ENROLLED` for a same program/field/start-year
   and `PROGRAM_CONFLICT` for any active record on the same field/start-year.
   Since an enrolled field-year blocks a second program, a single filed `plant`
   cannot earn both credit programs in one field-year.
5. **Observation/settlement.** `get_ecosystem_markets` returns the installed
   catalogue with `practice`, `eligibleCropIds`, `creditRatePerAcreYear` and
   `enablingTool: 'enroll_ecosystem_market'` via `ecosystemProgramCatalogue`
   (`observe-views.ts:123`). Enrollment debits the registry fee through
   `professional_fees`/`cash`.

## Gaps

- **F8 (Low):** `cover_crop` and `habitat_strip` both require `['plant']`; the
  prompt's "distinct action sets" is true for the practice strings but not for
  the required-action map. The multi-claim guarantee rests on the stacking
  guard, which is enforced today.
- **F7 (Low):** the enrolled `cropId` is only checked against the program's
  eligible list and is not persisted or compared to the field's crop stand.

## Confidence

`source-verified` for catalog load, eligibility predicate, required-action map,
guard wiring and record invariant; `runtime-probed` not performed.
