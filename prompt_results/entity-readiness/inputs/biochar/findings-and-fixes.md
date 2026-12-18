# Findings and fixes — biochar

Evidence class for every row: **source-verified** (current `src/`); no runtime probe,
no tests run. Severity order: Critical > High > Medium > Low.

| ID | Severity | Finding | Exact file/symbol fix | Positive / negative regression |
|----|----------|---------|-----------------------|--------------------------------|
| B-1 | High | `OUT_OF_WINDOW` is not a registered tool result code. The documented worst-use path (`applySoilAmendment` line 237) returns it; `src/farmbench/runner/dispatcher.ts` `envelope`/`invokeToolCore` (lines 719–725, 1575–1587) then converts it to `HARNESS_ERROR` with `harness:true`, so a legitimate domain refusal is scored as a harness fault. The same gap affects the latent `MISSING_INVENTORY` code (line 292). | In `src/farmbench/tools/tool-codes.ts`, add `'OUT_OF_WINDOW'` (and `'MISSING_INVENTORY'`) to `TOOL_RESULT_CODE_LITERALS` and to `DOMAIN_REJECTION_CODES`; keep `HARNESS_FAULT_CODES` unchanged. Optionally mirror in `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` if agents should branch on it. | Positive: apply to a `flowering`/`grain_fill`/`mature` field → `rejected` with `OUT_OF_WINDOW`, `harness` absent, state/hash unchanged. Negative: in-window apply still returns `OK` and appends the biochar record. |
| B-2 | Medium | Amendment records are never pruned. `MAX_AMENDMENTS_PER_FIELD = 6` (`soil-amendments.ts:71`) counts **all** records, active or expired; `applySoilAmendment` refuses at `records.length >= 6` forever. A field with six lifetime applications can never be re-treated — no recovery path. | Add `pruneExpiredAmendments(state, clock)` in `src/farmbench/engine/soil-amendments.ts` that drops records whose `amendmentEndOrdinal(record) < now` (authored 730-day clock, not capped `untilDay`), preserving remaining ids/sequence; call it from the Night/pass assembly in `src/farmbench/engine/market-system.ts#...` (the `deliverDueInputOrders` caller at line 987) or `src/farmbench/engine/facade.ts` tick assembly before `assertStateInvariants`. | Positive: after an authored window elapses, `get_amendment_status` no longer lists the stale record and a fresh `apply_soil_amendment` succeeds. Negative: an active 730-day biochar record is retained and its factors unchanged. |
| B-3 | Low | Biochar economics are not evidenced. Source shows the 9,800¢/acre debit and a positive uptake factor but no paired result proving a net gain; no fixed-seed response run was executed (source-only audit). | Add a paired biochar-vs-control verifier in `src/farmbench/validity/production-verifiers.ts` and a `biochar-treated`/`biochar-control` arm in `src/farmbench/runner/scenario-library.ts`, asserting treated-arm terminal NAV exceeds control across a multi-season seed set (report technical support and economics separately). | Positive: paired seeded runs show treated NAV > control with invariants clean. Negative: an inert-field control shows no yield/quality delta and no spurious NAV gain. |
| B-4 | Low | Duplicated price authority. `AMENDMENT_PROFILES.biochar.costCentsPerAcre` (9,800) and `catalog/data/products/soil_amendment.json#biochar.base_price.amount_cents` (9,800) are independent; application charges the catalog value but the observation drawer (`observe-alerts.ts:3706`) displays the profile value. They can drift. | In `src/farmbench/engine/soil-amendments.ts`, derive the profile's displayed price from `catalogAmendmentPriceCentsPerAcre('biochar')` (drop the literal `costCentsPerAcre` fields), and update `src/farmbench/engine/observe-alerts.ts#amendmentProfile` to read the single authority. | Positive: observed `costCentsPerAcre` equals the charged cents/acre. Negative: changing the catalog row changes both display and charge with no divergence. |
| B-8 | Low | Schema over-advertisement. `apply_soil_amendment`/`get_amendment_status` use generated fallback schemas admitting ~40 generic keys (`cropId`, `animal_id`, `productId`, `lot_id`, `yearIndex`, …). Under default (non-strict) validation `handlerArgSurfaceFor` treats the whole fallback set as honoured, so those keys are accepted but silently ignored; only four/five specific groups are echoed in `ignoredArgs`. | Declare explicit closed `inputSchema`s in `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries` limited to `fieldId`/`field_id`, `amendmentId`/`amendment_id` (plus `lotId` if exposed) and the echo groups; and register the generic keys as `echoed` or `unsupported` in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#AUDITED_TOOL_ARG_KEYS` so `unsupportedToolArgs` rejects them. | Positive: supplying `cropId` yields either an echoed `ignoredArgs` entry or a structured `unsupportedArgs` rejection. Negative: valid `fieldId`+`amendmentId` call is unchanged. |
| B-9 | Low | Out-of-window stage set is hidden. `AMENDMENT_OUT_OF_WINDOW_STAGES` (`flowering`, `grain_fill`, `mature`) has no tool or observation consumer, so an agent cannot learn the window before the (harness-misclassified) rejection. | In `src/farmbench/tools/registry/soil-amendments.ts#get_amendment_status` add `outOfWindowStages: AMENDMENT_OUT_OF_WINDOW_STAGES` to `data`, and add the same field to `src/farmbench/engine/observe-alerts.ts#amendmentProfile` (import from `soil-amendments.ts`). | Positive: status/observation disclose the three blocked stages. Negative: fields with no crop stand remain applicable in all stages. |

## Resolved since prior audit

Re-derived from current source; the following dated items are **not** re-reported
as open:

- **Long-duration expiry no longer shrinks.** `src/farmbench/engine/soil-amendments.ts#amendmentDurationDays`
  (179–188) returns the authored `durationDays` (730 for biochar) when present, and
  `#isActiveAmendment` (200–209) computes `appliedYearIndex*365 + appliedDay + 730`.
  `untilDay` stays capped at 730 for the invariant while `untilYearIndex` carries
  the real end year — a day-100 biochar is active through ordinal 830. **source-verified.**
- **Per-tick amendment-N inflation remediated.** `src/farmbench/engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick`
  (42–59) amortizes `nitrogenCreditKgHa / (durationDays×4)`; biochar's N credit is 0,
  so no N effect is claimed. **source-verified.**
- **Catalog price authority / closed schemas / at-most-once posting / non-destructive
  rejections / observation and invariant coverage** were verified present in current
  source (`catalog/products.ts#ProductCatalogSchema`, `registry.ts#TOOL_REGISTRY`
  duplicate guard, `ledger.ts#postLedgerEntry`, `soil-amendments.ts#applySoilAmendment`
  rejection branches, `observe-views.ts:5079`, `state/invariants-extra.ts:514–529`).
  The residual duplication is B-4. **source-verified.**
- The prompt's implementation note that `src/farmbench/engine/soil.ts#coverFractionForField`
  and `#nitrateLeachingKgHa` are "live soil-effect authorities for long-duration
  amendments" was checked: both are live functions, but neither reads amendment
  records; biochar's water effect reaches state through `amendmentWaterFactor →
  waterQuality` (`agronomy.ts:2015`). Not a defect; recorded in
  [stage 3](stage-03-application-mechanics.md). **source-verified.**

## Historical leads not used as current evidence

The previous `findings-and-fixes.md` (B-1/B-2/B-3/B-4/B-8) was read as a lead only;
IDs were preserved where the current source still supports them, and the current
actor/line citations above were re-derived from `src/`.
