# Findings and fixes

Counts: Critical 0, High 1, Medium 0, Low 0.

## F24-01 - High - `store_root_crop` persists a free caller clamp condition, bypassing paid protection

- **Evidence (source-verified):**
  - `src/farmbench/tools/registry/storage.ts:2841-2858` - `clampCondition` is taken from the caller (or `frostProtection:true`), defaults to `protected` when omitted, is only checked against the enum, and is persisted at `:3043` with no cost and no structural prerequisite.
  - `src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`:266-273`) - `protected: 1`, `warm: 1.8`, `wet: 2.4`, `frozen: 3`; consumed at `:1444-1446`.
  - `src/farmbench/tools/registry/storage.ts#protectClampPaid` (`:283-365`) - the intended paid path charges `PROTECT_CLAMP_COST_CENTS` (1,200), refuses an already-protected clamp, and raises storability by 0.1 to a 0.95 cap.
  - The structure half of the prior finding is fixed: `findOrCreateRootStructure` (`:444-...`) builds a real costed store with cash and owner-hour gates, called at `:2957-2969`.
- **Impact:** an agent gets the best-case decay multiplier for free by omitting the argument, and can also declare `warm`/`wet`/`frozen` with no physical basis. This makes the paid protection path dead in practice and makes storage economics optimistic.
- **Exact fix:** in `store_root_crop`, do not accept `clampCondition`/`frostProtection` as free labels. Derive the condition from persisted facts (structure condition, `holdingTempC`, `holdingRhPct`, `ventilationOn`) and require `manage_storage` protect-clamp (paid) to set `protected`; echo any caller value in `ignoredArgs`.
- **Positive regression:** Store a lot with `temperatureC: 15` and no prior protection -> persisted `clampCondition` is `warm` (multiplier 1.8), not `protected`.
- **Negative regression:** Store with `clampCondition: 'protected'` without a paid protect-clamp -> the label is ignored (or refused) and no 1,200c is bypassed; after `manage_storage` protect-clamp the lot is `protected` and exactly 1,200c is posted once.
