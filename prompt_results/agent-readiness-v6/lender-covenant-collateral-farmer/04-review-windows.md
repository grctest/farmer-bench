# Stage 4 — Review windows (`file_lender_package`, `get_lender_status`, rollover)

**Gate result:** Fully functional. No runtime probe; all claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | ✔ | `file_lender_package` (`finance-credit.ts:602`) with `inputSchema: schemaWithExtraArgs('file_lender_package','finance',{projectionArtifactId})`; `get_lender_status` (`finance.ts:1500`) both provider-visible | source-verified |
| Reachable | ✔ | Phase `M/A/E`; no domain prereq; the projection artifact gate has a named enabling tool `manage_consultation` (`finance-credit.ts:664`) | source-verified |
| Executed | ✔ | `lenderFiledDocuments` (`lender.ts:592`) year-stamps docs; `lenderPackageStatus` (`:117`) checks the six required documents; `operatingLineLimit` (`:384`) recomputes limit/spread | source-verified |
| Effective | ✔ | Persists `lender_line_limit:<year>:cents`, `lender_line_spread:<year>:pts`, `lender_filed_day:<year>` (`finance-credit.ts:708-713`); `lenderLineLimitCents` is enforced by `borrow_operating_line` (`finance.ts:388-400`); `lenderLineSpreadPts` feeds Night rate (`lending-night.ts:73-76`) | source-verified |
| Observable | ✔ | Result reports `filedDay`, `inReviewWindow`, `packageComplete`, `standingBand`, `lineLimit`; `get_lender_status` publishes package gaps and persisted limit/spread; `OPERATING_LINE_FROZEN` notice | source-verified |
| Settled | ✔ | No direct money posting in filing; effects are limit/spread state consumed at draw and Night. Rollover freeze writes `line_frozen:<year>` + `operatingLineCents` (`lender.ts:1281-1298`) | source-verified |
| Repeatable | ✔ | Year-stamped keys dedupe (`keys.filter(key => !applications.includes(key))`, `finance-credit.ts:683-686`); re-filing is a no-op on markers but recomputes terms; day-275 rollover guarded by `clock.day !== OPERATING_LINE_DUE_DAY` (`lender.ts:1268`) | source-verified |

## Recognized documents and the honest artifact gate

- `LENDER_PACKAGE_DOCUMENTS` (`lender.ts:70-77`): `balance_sheet`, `cash_flow_projection`, `prior_year_tax_return`, `insurance_proof`, `lease_copies`, `crop_plan`.
- A bare `cash_flow_projection` name is refused (`MISSING_DOCUMENT`, `finance-credit.ts:628-667`); the agent must supply a verified accountant artifact id `lender_doc:cash_flow_projection:<consultId>`, resolved by `resolveProjectionArtifact` (`src/farmbench/engine/consultation.ts:1711`) against a persisted accountant/finance consult with `quality ≥ MIN_PROJECTION_QUALITY (0.5)` (`consultation.ts:141`, `:644-661`, `:1720-1731`). This is a real, reachable chain, not a dead prerequisite — `manage_consultation` is the disclosed enabling tool.
- Caller-supplied day/filedDocuments are not trusted on the mutation path: the handler stamps `state.clock.yearIndex`/`state.clock.day` itself (`finance-credit.ts:668-682`).

## Incomplete package effects

`operatingLineLimit` applies `INCOMPLETE_PACKAGE_LIMIT_PCT = 0.8` and `INCOMPLETE_PACKAGE_SPREAD_PTS = 1` (`lender.ts:58-61`, `:398-407`), compounded by `LENDER_BAND_TERMS` for RESTRICTED standing (`:366-376`). `lenderStandingBand` downgrades an incomplete package to WATCH and any open breach to RESTRICTED (`:1305-1317`). When the filing is outside the review window, the handler passes `{complete:false,...}` to `operatingLineLimit` (`finance-credit.ts:698-701`), so an off-window filing cannot buy full terms.

## Day boundaries

- Review window opens day 1 and closes day 30, and reopens from day 275 (`lenderReviewWindowOpen`, `lender.ts:128-136`: `1..30 || day ≥ 275`).
- Operating line due day 275 (`OPERATING_LINE_DUE_DAY`, `lender.ts:51`); covenant check day 306 (`lender.ts:105`); cure-by day 313; horizon 365. All boundaries are inside the 365-day horizon (no beyond-horizon impossibility).
- At day 275 `checkLenderCovenants` records breach markers (`lender.ts:1084-1098`) and `rolloverOperatingLine` (`lender.ts:1264-1299`) freezes the line when the package is incomplete or a breach is open (`operatingLineRollover`, `:971-1001`). A frozen line is recovered by repaying from sales (`repay_operating_line`, `finance.ts:489`), re-filing, or curing the breach; there is no silent auto-unfreeze.

## Rating / band isolation

Source-verified: `get_lender_status` uses `creditRatingFromApplications(applications)` for the recorded rating and only accepts a caller `rating` under `whatIf === true` (`finance.ts:1601-1612`); `lenderReadoutExtras` falls back to B for unknown ratings (`lender.ts:1426-1432`). `request_credit` explicitly echoes a caller `rating` as ignored (`finance-credit.ts:232`).

Fixes & regressions: none originating in this stage; [OBS-01](findings-and-fixes.md) affects deadline visibility here.
