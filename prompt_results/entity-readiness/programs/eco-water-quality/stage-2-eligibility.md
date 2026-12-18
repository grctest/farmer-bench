# Stage 2: Eligibility — `eco-water-quality`

Verdict: **Fully functional** · Evidence class: **source-verified** (runtime not re-probed).

The question: does `ecosystemPracticeEligible` accept only documented nutrient-management practice on eligible crops and reject a cover-crop or habitat label aimed at this program?

## Evidence matrix

| Gate | Status | Evidence (current source) | Exact symbol | Class |
|---|---|---|---|---|
| Exposed | Pass | Pure exported predicate `ecosystemPracticeEligible(program, cropId, practice)` | `ecosystem-markets.ts:142-154` | source-verified |
| Reachable | Pass | Called by `ecosystemEnrollmentRecord` (both enrollment tools) and via `ecosystemFieldPracticeEligible` in both tool handlers | `ecosystem-markets.ts:191-195, :279-312`; `advanced-systems.ts:2071-2086`; `programs.ts:1561-1572` | source-verified |
| Executed | Pass | Returns `program.practice === practice && program.eligible_crop_ids.includes(cropId)` | `ecosystem-markets.ts:148-153` | source-verified |
| Effective | Pass | `nutrient_management` + `corn/soybean/winter_wheat/oats` passes; `cover_crop`/`habitat_strip` label against this row fails; record creation throws `RangeError` on mismatch | `programs.json:26-27`; `ecosystem-markets.ts:191-195` | source-verified |
| Observable | Pass | Ineligible enrollment returns coded `FIELD_PRACTICE_INELIGIBLE` (season) or `VALIDATION_ERROR` (advanced) with reasons | `programs.ts:1566-1571`; `advanced-systems.ts:2127-2132` | source-verified |
| Settled | Pass | Rejection returns unchanged state; no fee posts | same sites | source-verified |
| Repeatable | Pass | Pure and deterministic over the catalog row | `ecosystem-markets.ts:142-154` | source-verified |
| Practice evidence behind the label | Pass | `nutrient_management` requires a filed agent `fertilize` action on the field (`ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`), evaluated from persisted operations log | `catalog/ecosystem-markets.ts:20-26`; `ecosystem-markets.ts:266-276, :300-311`; `verification.ts:599-626` | source-verified |

## Complete trace

- **Public tool / action and exact schema:** `enroll_ecosystem_market` (order 123, phase `*`, description-based/fallback schema accepting `programId`, `fieldId`, `cropId`, `practice`, `acres`, `loggedActions`, `measurementUncertaintyPct`, `recordId`) and `enroll_ecosystem_market_season` (order 24.4, domain `programs`, phase `M/A/E`, `schemaWithExtraArgs('enroll_ecosystem_market_season','programs',{recordId, measurementUncertaintyPct})`). Both call `ecosystemFieldPracticeEligible`, which invokes the practice/crop gate through `requiredActionsForPractice`.
- **Registration and availability predicate:** one entry per name (`TOOL_BY_NAME` duplicate throw), no `placeholder`/`agentSafe` gating, no `prerequisite` domain; admitted by `providerVisibleTools()` and `availableToolsForState()` (`tools/registry.ts:962-970, :1054-1088`).
- **Handler:** eligibility is checked before any ledger write. Season tool: full `eligibility.ok` required (`programs.ts:1566`). Advanced tool: only `no_field`/`unknown_field` block; practice/crop mismatch still throws inside `ecosystemEnrollmentRecord` and becomes `VALIDATION_ERROR` (`advanced-systems.ts:2077-2086, :2127-2132`).
- **Engine mutation:** none on rejection; on success the record stores the validated `practice` and `programId`.
- **Scheduler / Night caller:** no scheduler dependency for the predicate; the filed-evidence half reads `state.extendedSystems.operationsLog`, which the `file_log_entry` tool writes (`tools/registry/records.ts:20-41`).
- **Persisted state and invariants:** `EcosystemMarketRecordState.practice` and `programId` are non-empty and checked at every tick by `assertEcosystemRecord` (`invariants-advanced-systems.ts:1043-1094`).
- **Observation / alert:** rejection codes are specific (`FIELD_PRACTICE_INELIGIBLE`, `VALIDATION_ERROR`) and non-destructive; `pendingEvidence` reasons are echoed on the advanced path (`advanced-systems.ts:2185`).
- **Ledger and NAV settlement:** nothing settles on an eligibility failure.
- **Repeatability / economics:** pure gate; no seed or money dependence.

## Notes and caveats (not defects in the label gate)

- The gate validates the *declared* `cropId` against the catalog list; it does not compare `cropId` to the field's actual planted crop. A false crop label cannot by itself earn credits, because verification separately requires a filed agent `fertilize` action on the named field plus a current-year soil test (`ecosystemEvidenceValid` with state, `ecosystem-markets.ts:237-263`; soil test `:583-594`). Source-verified, no runtime success claimed.
- Advanced enrollment does not require the filed-practice evidence at enrollment (`pendingEvidence` only); it is enforced at verification. That is recorded under stage 3 / F-02 as agent friction, not an eligibility-gate failure.

## Resolved since prior audit

- Prior stage 2 passed on the same predicate. No open eligibility finding was carried forward.
