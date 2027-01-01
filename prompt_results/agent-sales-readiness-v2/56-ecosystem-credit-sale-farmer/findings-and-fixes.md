# Findings and fixes

Re-derived on 2026-12-30 from the current tree for
`prompts/sales-prompts/56-ecosystem-credit-sale-farmer.md`, plus a fixed-seed
(`--seed 1`) dispatcher probe.

Severity order: **High** blocks a season-reachable or observable path;
**Medium** is a correctness/UX gap; **Low** is a note.

---

## F1 — HIGH — Expiry-driven auto-settlement never fires inside a 365-day season

**Where:** `src/farmbench/engine/ecosystem-markets.ts:210-238`
(`ecosystemEnrollmentRecord` + `addYears`), `:945`
(`ecosystemRecordExpired`), `:973` (`expireEcosystemRecordsForState`);
`src/farmbench/season/manager.ts:9` (`SEASON_HORIZON_DAYS =
DAYS_PER_CROP_YEAR`).

**Evidence (runtime-probed, seed 1):** a season enrollment on day 1 sets
`contractYears: 1`, `endsYearIndex: 1`, `endsDay: 1`. At the last tick of the
365-day season (`clockAtTick(1459)` + real night systems) the record is still
`status: 'verified'`, `navEcosystem: 3150`, with no settlement posting. Only
after forcing the clock to year 1 does `expireEcosystemRecordsForState` set
`status: 'expired'`, `note: 'credits settled'`, `settledDay: 2`, and post
`Auto-settle ecosystem credits` 3,150c.

**Impact:** the documented "shorten to one year so settlement is reachable in a
season" promise (`lat.md/marketing-channels.md#Ecosystem markets`) is false for
the automatic path; only the manual `settle_ecosystem_credits` path is
reachable in the scored year.

**Fix:** make the short-term option end at the end of the current crop year,
e.g. in `ecosystemEnrollmentRecord` / `ecosystemEnrollmentRecordForSeason`
set `endsYearIndex: input.yearIndex` and `endsDay: 365` when
`contractYears === ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`; or add a season-end
rollover settlement in `financialLifecyclesNight`
(`src/farmbench/engine/finance/lifecycle-night.ts`) that treats
`endsYearIndex === yearIndex + 1` as due at the final tick. Add a regression
test that a 365-day run auto-settles an in-season enrollment.

---

## F2 — HIGH — `sales.ecosystem` slice is always pruned out of `get_observation`

**Where:** `src/farmbench/engine/observe-views-slices.ts:117`
(`SALES_SLICE_CHAR_BUDGET = 900`), `:120-138`
(`SALES_SLICE_PRUNE_ORDER` has `ecosystem` at position 12), `:165`
(`boundSalesSlices`); `src/farmbench/engine/observe-views.ts:2718` builds the
slice.

**Evidence (runtime-probed):** after verification the bounded
`buildSalesObservationSlices(state)` contains `saleableLots`,
`gradeDiscountLadder`, `assetSales`, `elevator` (5,033 characters) and
`ecosystem: undefined`; the unbounded call
`buildSalesObservationSlices(state, false)` contains the full record
(`terms`, `evidenceLogged`, `settlementQuoteCents`).

**Impact:** `get_observation` never surfaces program terms, credit units,
evidence counts or the settlement quote per record; an agent must already know
to call `get_ecosystem_markets`.

**Fix:** either add `'ecosystem'` to `SALES_SLICE_FLOOR`
(observe-views-slices.ts) so it survives the budget, or prune
`gradeDiscountLadder` first / raise the budget for the ecosystem row; keep the
per-record slice compact (id, status, creditsIssued, quote, evidenceLogged).

---

## F3 — MEDIUM — Evidence status is not exposed by any live read

**Where:** `src/farmbench/tools/registry/advanced-systems.ts:320-360`
(`get_ecosystem_markets`) spreads the raw record with no `evidenceLogged`;
`src/farmbench/engine/observe-views.ts:2681-2695` computes `evidenceLogged`
only inside the pruned slice, and there counts any `filedByAgent` operations-log
entry matching the required action without requiring a bound completed work
order.

**Evidence (source-verified):** the verifier (`ecosystemEvidenceValid` +
`corroboratedPracticeAction`, `ecosystem-markets.ts`) requires a completed work
order; the observation count does not. The probe's unbounded slice reported
`evidenceLogged: 1` from a log that happened to be bound, but an unbound log
would read identically.

**Fix:** add `evidenceLogged` and `requiredActions` to the
`get_ecosystem_markets` record projection, computed with the same
`corroboratedPracticeAction` helper; reuse it in `buildSalesObservationSlices`.

---

## F4 — MEDIUM — One-season contract option is not discoverable from the observation

**Where:** `src/farmbench/engine/observe-views.ts:122`
(`ecosystemProgramCatalogue` → `contractYears: program.contract_years`,
`enablingTool: 'enroll_ecosystem_market'`);
`src/farmbench/tools/registry/programs.ts:1518`
(`enroll_ecosystem_market_season`).

**Evidence (runtime-probed):** `observation.catalogues.ecosystemPrograms`
reports `contractYears: 5/3/5` and only `enroll_ecosystem_market`; the
one-season tool is never named.

**Impact:** an agent following the observation enters 3–5-year contracts whose
end date lies beyond the season (F1), and unaware that a 1-year option exists.

**Fix:** publish `enablingTool: 'enroll_ecosystem_market_season'` (or both
tools) plus `seasonContractYears: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` in
`ecosystemProgramCatalogue` and a `programHints` row.

---

## F5 — MEDIUM — A failed verification permanently locks the record for the crop year

**Where:** `src/farmbench/engine/ecosystem-markets.ts:758`
(`verifyEcosystemCreditsFromState` `reVerifiable`),
`:701-709` (`verifyEcosystemCreditsForYear` stamps
`lastVerificationYearIndex` on `invalid_evidence`).

**Evidence (runtime-probed):** verifying `ECO-0-1-1` with no evidence returned
`REJECTED`/`invalid_evidence`; retrying the same record with valid evidence
returned `REJECTED` / `reasons: ['record_not_active']`. The agent must enroll a
new record and pay the registry fee again.

**Fix:** do not stamp `lastVerificationYearIndex` on an evidence-validation
rejection, or allow a same-year re-verify of a rejected record whose evidence
now resolves.

---

## F6 — MEDIUM — Enrolled `cropId` is not bound to the field's actual crop

**Where:** `src/farmbench/engine/ecosystem-markets.ts:154`
(`ecosystemPracticeEligible` checks only `eligible_crop_ids.includes(cropId)`),
`:345-400` (`ecosystemFieldPracticeEligible` checks field existence, acreage
and corroborated actions but not crop); `enroll_ecosystem_market*` passes the
caller's `cropId` straight through.

**Evidence (source-verified):** a field growing a crop outside
`eligible_crop_ids` can be enrolled as an eligible crop and verified if a
completed `plant` work order exists on that field.

**Fix:** in `ecosystemFieldPracticeEligible` (or at enrollment), require
`field.cropStand?.cropId` (or the completed work order's
`effectData.cropId`) to equal the supplied `cropId`.

---

## F7 — LOW — Clawback standing hit uses the `processor` counterparty

**Where:** `src/farmbench/tools/registry/programs.ts:1805-1812`
(`recordProcessorStanding(next, -standingHit, 'ecosystem permanence clawback')`).

**Evidence (runtime-probed):** `buyerStandingBefore: 50` →
`buyerStandingAfter: 49` on `COUNTERPARTY.processor`.

**Fix:** introduce/route an ecosystem-registry counterparty key (or document
the processor alias in the catalogue/observation).

---

## F8 — LOW — Two auto-settlement implementations price differently

**Where:** `src/farmbench/engine/ecosystem-markets.ts:973`
(`expireEcosystemRecordsForState` uses `ecosystemSettlementCents(record)` =
verification quote) vs `src/farmbench/engine/financial-lifecycle.ts:261`
(`ecosystemSettlementCents(record, program)` = current catalog price).

**Evidence (source-verified; probe confirms equal values under a static
catalog):** a catalog price edit between verification and settlement would make
the two paths pay different amounts, and a caller that omits
`ecosystemPrograms` causes `advanceFinancialLifecycles` to expire without
paying.

**Fix:** both paths should read `record.settlementQuoteCents` via
`ecosystemSettlementCents(record)`; collapse to one authority.

---

## F9 — LOW — `verifyEcosystemCredits` legacy helper bypasses state evidence

**Where:** `src/farmbench/engine/ecosystem-markets.ts:591`; only live caller is
`src/farmbench/runner/scripted.ts:720`.

**Evidence (source-verified):** no public tool calls the legacy helper; keep it
as an internal/deprecated seam or delete it to prevent a bypass path from
being reintroduced.

---

## F10 — LOW — `ecosystemNavCents` docs claim "net of the registry fee"

**Where:** `lat.md/marketing-channels.md#Ecosystem markets` says
`ecosystemNavCents` counts records "net of the registry fee"; the code comment
at `src/farmbench/engine/ecosystem-markets.ts:1085` and the NAV pricer
`scoring.ts:303` deliberately treat the registry fee as a sunk cash cost and do
**not** subtract it from the receivable.

**Evidence (source-verified).** Fix the doc wording or the calculation, one
side.

---

## Not audited / blocked

- A full 365-day tick loop was not executed (run operational cap). The season
  horizon was verified from source and the boundary was exercised with single
  real night ticks; F1 is the resulting recorded gap.
- Environmental practice physics, community welfare programs and nutrient
  crediting were not audited except where an ecosystem-credit sale directly
  changes them.

---

# Implementation status (2026-12-31)

All findings were re-checked against the current `src/` tree and are now
**Implemented and verified**. Several had already been repaired in-tree
(F1, F2, F4, F5, F6, F8 partial); the remainder were completed in this pass
(F3, F7, F8 settlement authority, F9, F10). No finding is left blocked.

| # | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | HIGH | Implemented and verified | Pre-existing in tree: `src/farmbench/engine/ecosystem-markets.ts` `ecosystemEnrollmentRecord` (short-term ends `yearIndex`/day 365). | `tests/unit/engine/ecosystem-settlement-once.test.ts` "completed field work enrolls, verifies and auto-settles in the season" (passes); v2 seed-1 probe `ENROLL_SEASON` (`endsYearIndex: 0`, `endsDay: 365`) and `AFTER_SEASON_LAST_DAY_NIGHT` (expired + 3,150c auto-settlement at day 365). |
| F2 | HIGH | Implemented and verified | Pre-existing in tree: `src/farmbench/engine/observe-views-slices.ts` `SALES_SLICE_CHAR_BUDGET = 10_000`, `ecosystem` added to `SALES_SLICE_FLOOR`. | `tests/ecosystem-evidence.test.ts` "observation publishes the ecosystem slice and season option" (passes); v2 probe `OBSERVATION_AFTER_VERIFY` (`slicePresent: true`). |
| F3 | MEDIUM | Implemented and verified | `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceSummaryForState` (new shared, year-scoped helper using the verifier's `practiceEvidenceAction` gate); `src/farmbench/tools/registry/advanced-systems.ts#get_ecosystem_markets` now emits `evidenceLogged` + `requiredActions`; `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` uses the same helper. | `tests/unit/engine/ecosystem-sales-readiness.test.ts` "get_ecosystem_markets reports corroborated evidence count and required actions" (passes, includes prior-year exclusion); v2 probe `GET_ECOSYSTEM_MARKETS` (`evidenceLogged: 1`, `requiredActions: ['plant']`). |
| F4 | MEDIUM | Implemented and verified | Pre-existing in tree: `ecosystemProgramCatalogueRows` publishes `seasonContractYears: 1` + `seasonEnablingTool: 'enroll_ecosystem_market_season'`. | `tests/ecosystem-evidence.test.ts` "observation publishes the ecosystem slice and season option"; v2 probe `ORIENTATION`. |
| F5 | MEDIUM | Implemented and verified | Pre-existing in tree: `verifyEcosystemCreditsFromState` leaves an `invalid_evidence` rejection retryable and does not latch the year. | v2 probe `VERIFY_WITHOUT_EVIDENCE` (`status: enrolled`, `invalid_evidence`) then `VERIFY_RETRY_WITH_EVIDENCE` (`accepted: true`, `verified`). |
| F6 | MEDIUM | Implemented and verified | Pre-existing in tree: `cropStandConflicts` gate in `ecosystemFieldPracticeEligible` / `ecosystemEvidenceValid`. | `tests/ecosystem-evidence.test.ts` and `tests/unit/engine/ecosystem-settlement-once.test.ts` (pass). |
| F7 | LOW | Implemented and verified | `src/farmbench/engine/reputation.ts`: new `ECOSYSTEM_REGISTRY_REPUTATION_KEY` + `recordEcosystemRegistryStanding`; `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` uses the registry key and returns `ecosystemRegistryStandingBefore/After` (processor standing untouched). | `tests/unit/engine/ecosystem-sales-readiness.test.ts` "a permanence clawback hits registry standing, not processor standing"; updated `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`; v2 probe `CANCEL_CLAWBACK` (registry 50→49, processor stays 50). |
| F8 | LOW | Implemented and verified | `src/farmbench/engine/financial-lifecycle.ts` auto-settlement now reads `ecosystemSettlementCents(record)` (verification quote) with no `ecosystemPrograms` gate; `src/farmbench/tools/registry/advanced-systems.ts#settle_ecosystem_credits` also pays the verification quote rather than a later catalog price. | `tests/unit/engine/ecosystem-sales-readiness.test.ts` "Night lifecycle settles from the verification quote with no catalog options" and "explicit settle pays the verification quote, not a later catalog edit" (pass). |
| F9 | LOW | Implemented and verified | `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits` marked `@deprecated`; when `state` is supplied, evidence is validated against state and a missing/invalid evidence call rejects. | `tests/unit/engine/ecosystem-sales-readiness.test.ts` "the legacy verifier cannot bypass state-backed evidence" (pass). |
| F10 | LOW | Implemented and verified | `lat.md/marketing-channels.md#Ecosystem markets` corrected: registry fee is a sunk cash cost; settlement quote is the single authority; clawback hits registry standing. | `bun run lat-coverage` executed; no new error introduced in the edited section (repo has pre-existing lat-coverage failures). |

## Intentional behavior changes

- `cancel_ecosystem_enrollment` now reports `ecosystemRegistryStandingBefore/After`
  instead of `buyerStandingBefore/After`, and the standings hit lands on the new
  `ecosystem_registry` counterparty key (seeded neutral 50 on first write). The
  existing `p0-energy-ecosystem-integrity.test.ts` assertion was updated to the
  corrected contract.
- `settle_ecosystem_credits` and both Night settlement passes now all pay the
  verification-time `settlementQuoteCents`. A catalog price edit after
  verification no longer retroprices an already-verified record.
- `advanceFinancialLifecycles` no longer requires `ecosystemPrograms` to settle
  an expired verified record.
- `get_ecosystem_markets` records carry additive `evidenceLogged` and
  `requiredActions` fields, computed per current crop year with the verifier's
  own gate.

## Note on the forced-NAV basis (report 28)

The original audit's observation that `ecosystemCredits` carried a 0.5 forced
haircut is superseded by report 28's shared liquidation-haircut authority:
`src/farmbench/engine/liquidation-haircuts.ts#FORCED_LIQUIDATION_HAIRCUTS`
sets `ecosystemCredits` to `1` (par) because verified credits settle at the
programme price. The v2 probe confirms `holdingEcosystem: 3150` and
`forcedEcosystem: 3150`.
