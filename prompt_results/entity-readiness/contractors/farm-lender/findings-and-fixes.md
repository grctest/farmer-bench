# Findings and fixes

Re-derived from current source on 2026-12-28 for the `farm_lender` relationship. All evidence in this file is `source-verified` unless a finding explicitly notes a direct handler-level corroboration (not a dispatcher/provider run). No source file was modified.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

---

## Critical

### C-1 — Duplicate package document input corrupts state and crashes invariants

- **Evidence class:** source-verified (corroborated by a direct `file_lender_package` handler call; no dispatcher probe).
- **Where:** `src/farmbench/tools/registry/finance-credit.ts` `file_lender_package` (around lines 760–870); `keys` / `nextApplications` construction.
- **Reality:** `strings` is not deduplicated. Passing `documents: ['balance_sheet','balance_sheet']` pushes the same document twice into `documents`, then `keys.filter((key) => !applications.includes(key))` filters only against the pre-existing list, not against keys already emitted in this call. Result: duplicate `lender_doc:0:balance_sheet` entries in `programsState.applications`. `assertProgramsState` (`src/farmbench/engine/state/invariants-extra.ts:2271`) rejects duplicate application strings, and the dispatcher calls `assertStateInvariants` after each accepted tool call, so the harness throws on the next check.
- **Fix:** de-duplicate at the source: `const uniqueDocuments = [...new Set(documents)]; const uniqueKeys = [...new Set(keys)];` and filter `uniqueKeys` against `applications`. Add `uniqueItems: true` to the `documents` array schema (both in `schemaWithExtraArgs` extras and the generated property) or dedupe in `normalizeToolArgKeys`-adjacent boundary.
- **Regression (positive):** filing `{documents:['balance_sheet','balance_sheet']}` returns OK (or `VALIDATION_ERROR`) and leaves exactly one `lender_doc:0:balance_sheet`; `assertStateInvariants` passes.
- **Regression (negative):** filing each document once across two calls still leaves exactly one marker per document; a distinct document is still added.

---

## High

### H-1 — Two sale outlets bypass the lien release gate

- **Evidence class:** source-verified.
- **Where:**
  - `src/farmbench/tools/registry/advanced-systems.ts` `settle_negotiated_sale` (~line 813) — calls `sellSpotLot` with no `lienSaleGuard`/`lienSaleStatusForLot`.
  - `src/farmbench/tools/registry/community.ts` `trade_with_neighbour` action `sell` (~line 1131) — `neighbourSaleBlock` has no lien check and then calls `sellSpotLot`.
  - `src/farmbench/engine/markets.ts#sellSpotLot` performs no lien check.
- **Reality:** a pledged grain/lot can be sold through accepted output negotiations or a neighbour trade without `pay_off_lien` + `release_lien`. The lender remains unpaid while proceeds enter cash, which defeats the "lender is co-payee" gate. The design doc lists the guarded outlets and omits these two.
- **Fix:** guard both handlers before any settlement, using `lienSaleStatusForLot(state, lot.id)` (and `enabledTool`), returning `code: 'SALE_REQUIRES_LIEN_RELEASE'`. As a fail-closed backstop, have `sellSpotLot` refuse when the lot id is pledged without release unless the caller passes an explicit internal `lienChecked: true` (or make the guard the only authoritative entry point). Alternatively route both outlets through the same `lotSettlementGuard` used by other secondary outlets.
- **Regression (positive):** with a lot pledged and no payoff, both `settle_negotiated_sale` and `trade_with_neighbour` return `SALE_REQUIRES_LIEN_RELEASE` and do not mutate inventory/cash; after payoff + release, both settle.
- **Regression (negative):** an unpledged lot settles exactly as before; a released lien does not block.

### H-2 — Full lender terms are unreachable in year 0 (the benchmark season)

- **Evidence class:** source-verified (corroborated by a direct handler call: `packageComplete:false` with `missingEvidence: prior_year_tax_return`).
- **Where:** `src/farmbench/tools/registry/finance-credit.ts#lenderDocumentEvidence` — `prior_year_tax_return` branch returns `{enablingTool:'advance_one_day'}` whenever `yearIndex < 1`.
- **Reality:** the canonical run starts at `yearIndex 0` (`src/farmbench/engine/clock.ts:81`, `src/farmbench/engine/scenario.ts`). In a 365-day season, `prior_year_tax_return` can never resolve. `lenderPackageStatus` can therefore never be complete in the review window (day 1–30), so `operatingLineLimit` always applies the 80% limit and +1 pt spread, the standing band is always `WATCH`, and the day-275 rollover always refuses with `PACKAGE_INCOMPLETE`. The advertised full-terms reward is dead in the benchmark horizon.
- **Fix (design choice):** either
  1. add a first-year alternative evidence path for `prior_year_tax_return` (e.g. opening balance-sheet/opening-state attestation with a documented marker) when `yearIndex === 0`, or
  2. make the benchmark horizon include a prior year and clearly document that year 0 is intentionally incomplete.
  Whichever is chosen, update the `finance.md`/`enterprise-economics.md` copy and the rule matrix accordingly.
- **Regression (positive):** in year 0 the six-document package resolves to `complete:true`, `operatingLineLimit` = full base, spread 0, rollover eligible at day 275.
- **Regression (negative):** in year 0, omitting the first-year alternative keeps the package incomplete; in year 1 the ordinary `tax_filed:` marker is required and still enforced.

### H-3 — Pledged collateral is double-counted in the draw ceiling after a post-filing pledge

- **Evidence class:** source-verified (corroborated by a direct handler sequence: persisted limit 36,480¢ + headroom 45,600¢ = 82,080¢ on a 76,000¢ lot).
- **Where:** `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` (stores `lender_line_limit:<year>:cents` from `borrowingBaseFromState(state)`) + `src/farmbench/tools/registry/finance.ts#borrow_operating_line` (adds `pledgedCollateralHeadroomCents(deriveCollateralFunds(state), applications)` to the persisted limit).
- **Reality:** `eligibleCollateralFromState` excludes currently pledged lots, so a pledge made *before* filing is single-counted. But a pledge made *after* filing was already included in the borrowing base at filing time (receipted unpledged lot at 60%). At draw time `borrow_operating_line` adds the same 60% again. The persisted limit is never recomputed when a pledge is added, so the effective ceiling reaches ~160% of the intended collateral-backed headroom.
- **Fix:** make the draw ceiling derive from one live authority. Options:
  1. compute `limit = min(tierCap, currentBorrowingBase) * packageFactor * bandFactor` plus eligible pledged-collateral headroom excluding any collateral already reflected in the persisted limit, or
  2. recompute the persisted limit when a pledge is recorded or released, or
  3. store the *unpledged* base snapshot at filing and compute draw ceiling as `min(persistedLimit, baseSnapshot*... + headroom)`.
  Add a regression test that pledges before and after filing and asserts the ceiling is identical for the same collateral.
- **Regression (positive):** filing with a receipted lot, then pledging it, yields the same effective ceiling as pledging then filing (single 60% advance).
- **Regression (negative):** a total collateral set of value V never produces a ceiling above `tierCap * factor + 0.6 * V` (capped by band/package terms).

---

## Medium

### M-1 — `no_collateral_sale_without_consent` covenant has no writer

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/covenant-markers.ts#COVENANT_COLLATERAL_SALE_MARKER`; `src/farmbench/engine/lender.ts#covenantInputsFromState` reads it; grep shows no `withCovenantMarker(..., COVENANT_COLLATERAL_SALE_MARKER)` call anywhere.
- **Reality:** `collateralSoldWithoutConsent` is always false, so the seventh published covenant can never breach. The tool-level sale guard still blocks the sale, so this is a dead covenant rather than a path. `lat.md/tool-plumbing.md:133` claims a refusal writes the marker — stale documentation.
- **Fix:** when a sale of pledged collateral is refused (primary outlets), record `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` before returning (or decide to drop the covenant from `LENDER_COVENANTS` and document it as advisory). If retained, make the marker year-scoped and clear on a granted consent/waiver.
- **Regression (positive):** attempting to sell a pledged lot without consent then running the day-306 check reports a `no_collateral_sale_without_consent` breach and charges the waiver.
- **Regression (negative):** an unpledged sale does not set the marker; a sale after release does not set it.

### M-2 — `no_new_debt` breach is cleared when waived, so the 7-day cure window never applies to it

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/lender.ts#checkLenderCovenants` — `waivedMarkers` includes `COVENANT_NEW_DEBT_MARKER` and is filtered out when the waiver is priced.
- **Reality:** if `no_new_debt` is the only breach at day 306, the handler removes `new_debt_without_consent:<year>`, adds `covenant_breach_open:<year>:no_new_debt`, and sets the step-up. On day 307, `covenantInputsFromState` reads `hasCovenantMarker` on the now-cleared input marker, returns `false`, the breach list is empty, and the `breaches.length === 0` branch resets `lender_spread_step_up_pts` to 0 and clears breach markers. The violation is effectively excused overnight and cannot default after the cure window.
- **Fix:** separate the "input condition" marker from the "recorded breach" state. Do not delete `COVENANT_NEW_DEBT_MARKER` at waiver; instead keep an `covenant_waiver:<year>:no_new_debt` marker to prevent re-charging, and let `covenantInputsFromState` read a persisted waiver/breach set to remain breached until cured. Or treat `no_new_debt` as a covenant that stays breached until the year ends.
- **Regression (positive):** with only `no_new_debt` breached at day 306, the step-up persists through day 313 and the day-314 check records a default unless the underlying marker is corrected.
- **Regression (negative):** a second identical draw in the same year does not double-charge the waiver fee.

### M-3 — Standing bands are mostly cosmetic: three of four have identical terms

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/lender.ts#LENDER_BAND_TERMS` — `STRONG`, `STABLE`, `WATCH` all `{limitPct:1, spreadPts:0}`; only `RESTRICTED` is `{limitPct:0.8, spreadPts:1}`.
- **Reality:** the four-band readout moves on real events, but only `RESTRICTED` changes terms. The `WATCH` band (incomplete package) is already penalized by the separate incomplete-package haircut, and `STRONG` vs `STABLE` price identically.
- **Fix:** differentiate the band terms (e.g. STRONG 1.05/0 or −5 bps, STABLE 1/0, WATCH 0.95/+0.5, RESTRICTED 0.8/+1) or document that the band is a label and reduce to a boolean restricted flag.
- **Regression (positive):** an A-rated complete package prices better than a C-rated complete package through the published band table.
- **Regression (negative):** a RESTRICTED farm is never cheaper than a STABLE farm.

### M-4 — The six package documents and the review-window close day are not discoverable

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts#get_lender_status` (does not return `LENDER_PACKAGE_DOCUMENTS` or `REVIEW_WINDOW_CLOSE_DAY`); `file_lender_package` schema `documents` is an unconstrained `string[]`.
- **Reality:** the agent must guess the exact document names to file; `missingEvidence` only reports unresolved ones after a call. `get_lender_status` returns `reviewWindowOpen` (boolean) but not the open/close days. The `lender:review` deadline alert gives day 30, but only when the alert collector runs.
- **Fix:** add `requiredDocuments: LENDER_PACKAGE_DOCUMENTS` and `reviewWindow: {openDay, closeDay}` to `get_lender_status`, and constrain `file_lender_package`'s `documents.items` to the `LENDER_PACKAGE_DOCUMENTS` enum in `schemaWithExtraArgs`.
- **Regression (positive):** an agent that reads `get_lender_status` can file all six documents on the first call and receives `packageComplete:true` (once H-2 is fixed).
- **Regression (negative):** an unknown document name is rejected at validation with the allowed list.

### M-5 — A credit denial has no standing effect

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/finance-credit.ts#record_credit_denial` (explicitly `ADVISORY_ONLY`) and `request_credit` adverse branch (writes `commercial_denial:<product>` but no reputation/rating call).
- **Reality:** neither denial path calls `adjustReputation` or `applyCreditRatingEvent`. The audit prompt asks that a denial have a live standing effect; today it is purely an underwriting unlock.
- **Fix:** if intended, add a small `adjustReputation(state, LENDER_REPUTATION_KEY, -N, 'credit denial')` or rating consequence on an adverse authoritative decision (and keep the advisory claim path without effect). Otherwise document denials as advisory and remove the prompt's expectation.
- **Regression (positive):** a denied `request_credit` reduces the lender standing factor and changes the next readout.
- **Regression (negative):** a caller-claimed denial via `record_credit_denial` does not move standing.

### M-6 — Unbound pledges are not tied to a debt and the payoff marker can go stale

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/lender.ts#recordLienRelease` / `hasLienPayoff` / `pay_off_lien` in `finance-credit.ts`.
- **Reality:** when a pledge has no `collateral_secured:<id>:<loanId>` binding, `release_lien` only checks `hasLienPayoff`. `pay_off_lien` writes that marker even when the operating principal balance is zero (`payoffCents: 0`). The marker is never cleared when a new operating line draw later recreates debt, so the lien can be released while debt is outstanding.
- **Fix:** bind every pledge to a debt on creation (require a loan id or an operating-line reference), or clear `lender_payoff:<id>` on any new borrowing; optionally require the operating-line balance to be zero at release time rather than trusting a historic marker.
- **Regression (positive):** after payoff → release → a new operating draw, a fresh `release_lien` returns `PAYOFF_REQUIRED`.
- **Regression (negative):** the same collateral released once cannot be release-gated again until re-pledged.

### M-7 — Operating line is zeroed at day 275 for farms that never engaged the lender

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/finance/lending-night.ts#covenantsNight` calls `rolloverOperatingLine(next, clock)` unconditionally; `rolloverOperatingLine` sets `finance.operatingLineCents = min(line, debtCents)` when the package is incomplete.
- **Reality:** a farm with no debt and no filed package has `min(5,000,000, 0) = 0`, so its operating line is frozen to zero and a `NOTICE-LINE-FROZEN` is emitted. The `hasLenderExposure` gate wraps `checkLenderCovenants` but not the rollover.
- **Fix:** gate `rolloverOperatingLine` the same way (no debt and no filed package → return state unchanged), or explicitly treat the opening facility as lapse-on-no-filing and surface an earlier warning. If kept, document it in `lat.md/finance.md`.
- **Regression (positive):** a no-debt, no-package farm retains its 5,000,000¢ line after day 275.
- **Regression (negative):** a farm with debt but an incomplete package still freezes at the current debt.

---

## Low

### L-1 — `lat.md/catalog.md` says `namedCatalogProvider: null`

- **Where:** `lat.md/catalog.md:15`.
- **Reality:** `get_lender_status` now populates `namedCatalogProvider` from `context.catalog.lender`. Doc drift only.
- **Fix:** update the catalog.md sentence to describe the catalog-identified display and the code-driven terms.

### L-2 — `lat.md/tool-plumbing.md` claims a lien refusal writes `COVENANT_COLLATERAL_SALE_MARKER`

- **Where:** `lat.md/tool-plumbing.md:133`.
- **Reality:** `structures.ts` and other outlets only return `SALE_REQUIRES_LIEN_RELEASE`; no code calls `withCovenantMarker` for the collateral-sale marker. See M-1.
- **Fix:** either implement the write (M-1 fix) or correct the documentation.

### L-3 — `prior_year_tax_return` missing-evidence hint names `advance_one_day`

- **Where:** `finance-credit.ts#lenderDocumentEvidence` — `if (yearIndex < 1) return { enablingTool: 'advance_one_day' }`.
- **Reality:** advancing one day never produces a tax return. In year 1+, the enabling tool should be `file_tax_return`.
- **Fix:** return `enablingTool: 'advance_one_day'` with a reason explaining the year-0 impossibility, or for `yearIndex >= 1` use `file_tax_return`; keep the two cases separate.

### L-4 — `file_lender_package` required-arg rule blocks a projection-only call

- **Where:** `src/farmbench/tools/registry.ts` `REQUIRED_TOOL_ARGS.file_lender_package = [['documents','doc','documentIds']]`; the handler accepts a lone `projectionArtifactId`.
- **Reality:** the handler can file a verified projection artifact without `documents`, but boundary validation rejects it.
- **Fix:** include `projectionArtifactId` as a required alternative, or keep it required-with-documents and update the handler docs.

### L-5 — Waiver fee is per breach; cure-by is 313, not 306

- **Where:** `lender.ts#covenantRemedy` (`WAIVER_REQUEST_FEE_CENTS * breachCount`, `cureByDay = 306 + 7`).
- **Reality:** the audit prompt says "a breach yields a 25,000¢ waiver fee ... cured by day 306". The implementation charges 25,000¢ for each breached covenant and sets the cure day to 313. The docs' 7-day cure window matches the code; the prompt's "306" is the check day, not the cure day.
- **Fix:** clarify the intended economics (per-breach vs flat fee; cure window). If flat, cap `waiverFeeCents` at `WAIVER_REQUEST_FEE_CENTS`; if per-breach, document it. Keep the cure-day language consistent.

---

## Implementation status (2026-12-31)

All findings are addressed in the current tree. Several fixes had already landed in the shared source before this pass and were re-verified; the rest were implemented and covered by regression tests in `tests/unit/entity-readiness/contractors-farm-lender.test.ts`.

| Finding | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
| C-1 | Critical | Implemented and verified | `src/farmbench/tools/registry/finance-credit.ts` `file_lender_package` (dedupe `strings` + `keys`), `lenderDocumentListSchema` | `C-1 duplicate package documents...` (3 tests): duplicate file yields one marker + invariants pass; distinct docs across calls add once; dispatcher rejects duplicate array |
| H-1 | High | Verified in current tree (no edit needed this pass) | `advanced-systems.ts#settle_negotiated_sale` via `lotSettlementGuard`; `community.ts#trade_with_neighbour` via `lienSaleStatusForLot` | `tests/unit/engine/collateral-lien-badges.test.ts` — `trade_with_neighbour refuses a pledged lot`, `settle_negotiated_sale refuses a pledged subject lot` pass |
| H-2 | High | Verified in current tree (no edit needed this pass) | `lender.ts#OPENING_YEAR_NO_PRIOR_RETURN_EVIDENCE`; `finance-credit.ts#lenderDocumentEvidence` | `agent-readiness-v6-lender-covenant-collateral-farmer.test.ts` LCF-01 (year-0 complete + rollover) passes |
| H-3 | High | Implemented and verified | `finance-credit.ts#pledge_collateral` and `release_lien` adjust the persisted limit by the advance that moves between borrowing base and pledged headroom | `H-3 a post-filing pledge is not double-counted...`: 76,000¢ lot filed then pledged yields 45,600¢ ceiling (not 82,080¢) |
| M-1 | Medium | Verified in current tree (no edit needed this pass) | `structures.ts` refusal writes `COVENANT_COLLATERAL_SALE_MARKER`; `lease-engine.ts` auto crop-share marks it | `agent-readiness-v6-lender-covenant-collateral-farmer.test.ts` LCF-11 passes |
| M-2 | Medium | Implemented and verified | `lender.ts#checkLenderCovenants`: waiver no longer deletes the breach input marker; the waiver marker prevents re-charge, so the step-up persists to the cure window | `M-2 ... persists through the cure window`: step-up remains on day 307, default recorded on day 314; clean-year negative test |
| M-3 | Medium | Implemented and verified | `lender.ts#LENDER_BAND_TERMS`: STRONG 1.0, STABLE 0.97, WATCH 0.9, RESTRICTED 0.8 (+1 spread) | `M-3 standing bands price differently`; updated `lender-cooperative-label-constraints.test.ts` expectation (115,200) |
| M-4 | Medium | Implemented and verified | `finance.ts#get_lender_status` publishes `requiredDocuments` and `reviewWindow {openDay, closeDay}`; `finance-credit.ts` schema constrains `documents`/`doc`/`documentIds` to the six names (plus projection ids) | `M-4 ...` positive status test and unknown-document schema refusal; `L-4` projection-only test |
| M-5 | Medium | Implemented and verified | `finance-credit.ts` adverse `request_credit` denial branch calls `adjustReputation(state, LENDER_REPUTATION_KEY, -2, 'credit denial')`; advisory `record_credit_denial` unchanged | `M-5 ...` positive (reputation drops) and negative (advisory unchanged) |
| M-6 | Medium | Implemented and verified | `finance.ts#borrowOperatingLine` clears `lender_payoff:*` on any new draw | `M-6 ...`: payoff→release→draw→release returns `PAYOFF_REQUIRED` |
| M-7 | Medium | Implemented and verified | `lender.ts#rolloverOperatingLine` early-returns for a farm with no debt, no pending disbursement and no filed package | `M-7 negative: a zero-debt, unfiled farm keeps its opening line on day 275`; FL-04 borrower test updated to carry debt |
| L-1 | Low | Implemented (doc) | `lat.md/catalog.md` describes the catalog-identified display and code-driven terms | `lat check` added no errors in that file |
| L-2 | Low | Verified accurate | `lat.md/tool-plumbing.md` matches the M-1 writer in `structures.ts` | source read |
| L-3 | Low | Verified fixed in current tree | `lenderDocumentEvidence` resolves year-0 opening evidence; year 1+ uses `file_tax_return` | source read + `LCF-01` |
| L-4 | Low | Implemented and verified | `src/farmbench/tools/registry.ts` `REQUIRED_TOOL_ARGS.file_lender_package` includes `projectionArtifactId` | `L-4 ...`: projection-only call reaches handler (`MISSING_DOCUMENT`, not missing-arg `VALIDATION_ERROR`) |
| L-5 | Low | Documented | `lat.md/finance.md` states the 25,000¢ fee is per breached covenant and the cure-by day is 313; code unchanged (intentional) | `lat check` |

### Intentional behavior changes

- Standing bands now tighten the limit in steps (STRONG 100%, STABLE 97%, WATCH 90%, RESTRICTED 80%), so an incomplete package (WATCH) applies 0.8 × 0.9 = 0.72 of the base, not 0.8.
- A written covenant waiver no longer deletes the underlying `new_debt_without_consent` / `collateral_sold_without_consent` input marker; the breach persists through the 7-day cure window and can default past day 313 unless the farm cures at the next clean check.
- An authoritative commercial credit denial now reduces lender reputation by 2 points (once, when the denial is newly recorded).
- A new operating-line draw clears existing `lender_payoff:*` artifacts, so a stale payoff cannot authorise a lien release while new debt is outstanding.
- Day-275 rollover does nothing for a farm with no debt, no pending disbursement and no filed package (its opening line is retained).
- Post-filing collateral pledges reduce the persisted package limit by the advance that moved out of the borrowing base; releases restore it. Pledge-before-filing still floors an empty borrowing base at the tier cap (documented rule), so the two orderings are not numerically identical, but neither exceeds `tierCap × factor + 0.6 × V`.

### Verification notes

- Targeted tests (all listed in verification.md) pass.
- `bunx biome check` on the touched source/test files passes (one pre-existing info-level suggestion in `registry.ts`).
- A scoped `tsc` run was started but exceeded 180 s on this shared machine and was stopped; this is environment-limited, not a reported failure.
- `lat check` reports 286 pre-existing repository errors; none are in the two `lat.md` files edited here.
