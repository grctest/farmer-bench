# Findings and fixes

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## P29-01 (Low) — Design-doc references point at missing files

- Evidence class: source-verified.
- File/symbol: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` named by the brief but absent from `lat.md/`.
- Why: the "current implementation map" cannot be consulted; the auditor must re-derive from source.
- Exact fix: regenerate the docs or repoint the brief at surviving docs (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`).
- Regression scenario (positive): every referenced doc resolves.
- Regression scenario (negative): a missing doc is reported by the doc-link check, not silently skipped.
- Re-verified: `lat.md/*.md` contains none of the four files (source-verified by glob); surviving docs include `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `architecture.md`. Fix assessment: valid as written.

## Prior leads re-derived (not reproducible)

- **V29-04 (High), MRTN unreachable and credited rate not surfaced: not reproducible.** `get_corn_mrtn_n_rate_band` is a provider-visible, non-placeholder `phase:'*'` entry (`observe.ts:686`); its handler calls `cornMRTNNitrogenBand` (`:715`) and returns the builder's own `rateLbNPerAcre`/`creditedRecommendation` from `authoritativeCreditedNRecommendation` (`:787-841`). The fertilizer work-order builder calls the same function (`registry-work-orders.ts:1484`), so read and write agree.
  - **Enhancement pass: INVALIDATED as stated.** Re-verified `observe.ts:686-697` (registered, `phase:'*'`, no availability predicate in `availableToolsForState` `registry.ts:747-771`), `previousCropId` admitted by the schema fallback table (`input-schema-fallbacks.ts:109-114`) and `schemaWithExtraArgs` (`schema-extras.ts:20-46`), and the credited rate returned at `observe.ts:840-841`. The unreachability claim is false and the shared credited rate is surfaced. The narrower read/write divergence that does exist is recorded separately as NEW-01.
- **`nitrateCreditDecay` "not wired": contradicted.** It has a production caller at `registry-work-orders.ts:1457`.
  - **Enhancement pass: confirmed.** Re-verified `registry-work-orders.ts:1453-1464` inside the fertilizer builder and the definition at `nutrient-timing.ts:129-144` (source-verified). The prompt note "do not mark `nitrateCreditDecay` as wired" is stale.
- **Credit-band constants:** `SOYBEAN_NITROGEN_CREDIT_BAND` and `ALFALFA_NITROGEN_CREDIT_BANDS` are consumed inside `nutrient-recommendations.ts` (`:648`, `:620-623`); they are wired into the recommendation path.
  - **Enhancement pass: CORRECTED.** Not true as stated. `:648` reads `SOYBEAN_NITROGEN_CREDIT_LB_AC` (`:182`) and `:620-623` reads `legumeNitrogenCreditLbAc` (`:261-270`), which uses `ALFALFA_NITROGEN_CREDIT_LB_AC` (`:212-219`); both `SOYBEAN_NITROGEN_CREDIT_BAND` (`:185-189`) and `ALFALFA_NITROGEN_CREDIT_BANDS` (`:222-226`) are exported with no caller anywhere in `src/farmbench` (see NEW-02).

## New findings (enhancement pass)

## NEW-01 (Medium) - MRTN readout and fertilizer builder decay nitrate credit differently

- **Severity:** Medium (read/write guidance disagree; hidden state).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/observe.ts#get_corn_mrtn_n_rate_band` (`:755-773`, `:787-796`, `:840`); `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` (`:484-525`); `src/farmbench/tools/registry-work-orders.ts:1449-1464,1484-1492`; `src/farmbench/engine/nutrient-timing.ts#nitrateCreditDecay` (`:129-144`).
- **Why:** The read tool passes `soilTestNitrateCredit(...).creditedKgHa`, whose freshness factor is `1` unless a crop is standing (`soil-test.ts:515-517`; `activeGrowingConditions = field.cropStand !== undefined` at `observe.ts:770`). The builder always applies `nitrateCreditDecay(measuredKgHa, ageDays, halfLifeDays)` regardless of crop stand (`registry-work-orders.ts:1453-1464`). On a bare field - exactly the fall-anhydrous case - the readout reports an undecayed nitrate credit and therefore a lower recommended N rate than the builder computes, so the agent is shown a different rate than the order guidance uses.
- **Exact fix:** extract one helper `decayedNitrateCreditLbNPerAcre(test, clock, activeGrowing)` used by both callers and decide the active-growing rule once (apply growth attenuation in both, or apply half-life decay in both).
- **Positive regression:** for one soil test on a bare field the readout's `rateLbNPerAcre` equals `authoritativeCreditedNRecommendation` with the builder's `soilNitrateLbNPerAcre`.
- **Negative regression:** with a standing crop both still apply the growth freshness factor exactly once.

## NEW-02 (Low) - credit-band constants are exported but unreferenced

- **Severity:** Low (localized doc/helper drift).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND` (`:185-189`), `#ALFALFA_NITROGEN_CREDIT_BANDS` (`:222-226`).
- **Why:** Both constants are documented in `lat.md/nutrient-herd-detail.md` (Recommendations) as the credit authorities, but nothing in `src/farmbench` reads them; the live path uses the scalar `SOYBEAN_NITROGEN_CREDIT_LB_AC` and `ALFALFA_NITROGEN_CREDIT_LB_AC` instead. The published band and the applied credit can drift apart silently.
- **Exact fix:** derive the scalars from the band constants (for example the midpoints) or delete the unused bands and point the documentation at the scalars.
- **Positive regression:** changing a band value changes the recommended rate.
- **Negative regression:** the no-double-count soybean rule still holds.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| P29-01 | Confirmed (Low) |
| V29-04 | Invalidated as stated (reachable; credited rate surfaced) - residual divergence is NEW-01 |
| `nitrateCreditDecay` unwired | Confirmed contradicted (caller `registry-work-orders.ts:1457`) |
| Credit-band constants | Corrected - band constants are dead; scalars are wired (NEW-02) |
| NEW-01 | New (Medium) - nitrate-credit decay divergence |
| NEW-02 | New (Low) - dead credit-band constants |

Counts: confirmed 2 / corrected 1 / invalidated 1 / new 2. No fix collides with another report: NEW-01 stays inside the nitrate-credit helper, and NEW-02 only touches recommendation constants.
