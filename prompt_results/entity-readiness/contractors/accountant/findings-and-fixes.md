# Findings and fixes

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree for
`prompts/plan-prompt/contractors-13-accountant.md`.
Evidence class for every finding below: **source-verified**. No runtime probe
was run.

Severity ladder: **Critical** (core-loop blocker, state corruption, harness
crash or money mint) · **High** (advertised capability dead, materially
misleading, economically exploitable or major compliance gap) · **Medium**
(partial mechanic, hidden state or material agent friction) · **Low**
(localized schema/document/helper drift).

| ID | Severity | Status | Finding | Evidence |
|---|---|---|---|---|
| ACC-01 | Critical | open | Accountant reply writes raw `tax_filed:<year>:` and `tax_election:<year>:` application markers, impersonating `file_tax_return`/`set_tax_election`; this blocks the real filing and tax settlement while `finance.taxLastFiled` stays unset | source-verified |
| ACC-02 | High | open | Election deliverable is not a real election: it stamps the current/default asset class (machinery) and blocks the farmer's own `set_tax_election`, even when no purchase basis exists | source-verified |
| ACC-03 | High | open | Loan-package gate accepts an accountant projection regardless of the 90-day `STALE_ADVICE_DAYS` expiry; observation says the advice is expired while `file_lender_package` still accepts it | source-verified |
| ACC-04 | High | open | Ready-reply observation for a finance advice names the wrong enabling tool: `record_crop_plan` for `change_plan`, `none` for `no_action`; the projection/`file_lender_package` path is never named | source-verified |
| ACC-05 | Medium | open | No projected cash-flow content is returned or persisted; `buildCashFlowReport` is computed and discarded except for `postingCount`/`netCents`, so the agent cannot read the projection | source-verified |
| ACC-06 | Medium | open | A low-quality (<0.5) reply can `resolve_second_opinion` to a "cleared" state, but the deliverable `quality` is unchanged and still fails the lender quality gate; re-asking the same brief is blocked for 90 days | source-verified |
| ACC-07 | Medium | open | The `tax_filed` marker's `prepaidApplied` field is `min(income, deductions)`, not prepaid tax actually applied; `postUnderpaymentPenalty` computes a wrong shortfall | source-verified |
| ACC-08 | Low | open | `verifiedProjectionDocumentKeys` has no production caller; docs say it lets the lender gate verify, but the live gate uses `resolveProjectionArtifact` | source-verified |
| ACC-09 | Low | open | `INSUFFICIENT_FUNDS` from `requestConsultation` returns no `enablingTool`/`requiredCents`; the tool envelope strips the handler data to `{specialistId}` | source-verified |
| ACC-10 | Low | open | `assertConsultationState` validates `deliverable` but not `taxDeliverables`, so malformed tax-deliverable records pass invariants | source-verified |
| ACC-11 | Low | open | Booking/cancelling a consultation after `close_period` in the same tick throws `TypeError` (`HARNESS_ERROR`) because the handler does not pre-check the ledger watermark | source-verified |

## Previously reported items re-checked

- **S-02 resolved:** `cancelConsultation` reverses the booking standing for
  vet/agronomist/nutritionist (`-1`) on cancellation; accountant has no
  counterparty standing to reverse (correct).
- **Fee, lag, reply resolution and lender-artifact settlement are live:** see
  `01`–`13`; not re-reported as open.
- **Ready-reply alert existence is not the gap:** `consultationAlerts` emits
  `replyState: 'ready'` and `buildObservationTail` spreads it. The gap is the
  *enabling tool* and freshness (ACC-03/ACC-04).

---

## ACC-01 — Critical — Accountant reply forges `tax_filed:`/`tax_election:` markers and blocks the real tax authority

**Where:**
`src/farmbench/engine/consultation.ts#advanceConsultationNight`
(`taxDeliverables` + the `addedTaxKeys` applications write);
`src/farmbench/engine/tax.ts#applyTaxElection`, `#postYearEndTaxExtension`,
`#postUnderpaymentPenalty`, `#TAX_FILED_PREFIX`, `#TAX_ELECTION_PREFIX`;
`src/farmbench/tools/registry/finance-tax.ts` (`file_tax_return`,
`set_tax_election`); `src/farmbench/engine/finance/tax-audit-night.ts`.

**What current source does (source-verified):**
When a resolved accountant reply has `quality >= MIN_PROJECTION_QUALITY`, the
handler builds two `taxDeliverables`:

```ts
documentKey: `${TAX_ELECTION_PREFIX}${yearIndex}:${election.assetClass}`
documentKey: `${TAX_FILED_PREFIX}${yearIndex}:${incomeCents}:${deductionsCents}:${prepaidApplied}`
```

`advanceConsultationNight` appends every `taxDeliverables` key to
`programsState.applications` (`addedTaxKeys`). Those key shapes are the same
ones the real tax tools use:

- `file_tax_return` rejects with `ALREADY_FILED` when any
  `tax_filed:<year>:` marker exists
  (`finance-tax.ts`, the `applications.some` guard).
- `set_tax_election` rejects with `ALREADY_ELECTED` when any
  `tax_election:<year>:` marker exists (`tax.ts#applyTaxElection`).
- `postYearEndTaxExtension` treats the marker as a filed return and skips the
  extension memo.
- `postUnderpaymentPenalty` reads `tax_filed:` and posts at most a 500 bps
  `taxes`/`cash` penalty on a computed shortfall, not the tax due.
- `taxAuditNight` only audits `state.finance.taxLastFiled`, which the
  accountant path never sets, so the forged filing is never audited.

Result: booking the accountant (the recommended early engagement for the
lender package) makes a real year-end return impossible for that crop year,
never posts the year's income tax (only a penalty), never records
`finance.taxLastFiled`, and leaves the observation's `filedThisYear` false
while `file_tax_return` says `ALREADY_FILED`. In year 1 the marker can also
satisfy `prior_year_tax_return` in `lenderDocumentEvidence` without a real
filed return.

**Why it matters:** state corruption in the tax seam, a multi-hundred-thousand
cent compliance/economic leak (the only remaining charge is a 5% penalty),
false tax status, and a dead-end recovery path for the agent.

**Fix:** do not use `TAX_FILED_PREFIX` or `TAX_ELECTION_PREFIX` for
consultation deliverables. Give the accountant deliverables their own
non-authoritative prefixes (e.g. `accountant_tax_preview:` /
`accountant_election_recommendation:`), return them on the consultation record
only, and require the agent to apply them through `file_tax_return` /
`set_tax_election`. If the intended design is that the accountant *files*,
then the handler must call the same settlement path as `file_tax_return`
(apply pending capital gains, apply prepayments, post `taxes`/`cash`, stamp
`finance.taxLastFiled`, write `CAPITAL_GAINS_TAXED_PREFIX`) and never prevent
a later statutory filing.

**Regression scenarios:**
- Positive: with an accountant reply resolved in year 0, the agent can still
  call `file_tax_return` on day 300; the return settles tax due and sets
  `finance.taxLastFiled`.
- Negative: an `applications` list containing a manually injected
  `tax_filed:0:...` marker still cannot satisfy the prior-year lender document
  unless it was produced by the real filing settlement.

## ACC-02 — High — Election deliverable is a hollow default and locks the election

**Where:** `src/farmbench/engine/consultation.ts#advanceConsultationNight`
(`tax_election` deliverable), `src/farmbench/engine/tax.ts#taxElectionState`,
`#applyTaxElection`, `#recordedTaxElectionAssetClass`.

**What current source does (source-verified):**
`taxElectionState(state)` defaults `assetClass` to
`recordedTaxElectionAssetClass ?? 'machinery'`. The consultation deliverable
is gated only by `quality >= MIN_PROJECTION_QUALITY`, not by any recorded
purchase basis. A confident reply on a farm with no basis still emits
`tax_election:<year>:machinery`, which `applyTaxElection` treats as an
existing election and rejects the farmer's later `set_tax_election` with
`ALREADY_ELECTED`. The accountant never makes or validates an election
choice, and the deliverable has no consumer other than this accidental lock.

**Fix:** as ACC-01; additionally require `election.eligibleSpendCents > 0` and
a validated `assetClass` (through `validateTaxElection`) before recording any
election recommendation, and keep it distinct from the authoritative marker.

**Regression scenarios:**
- Positive: after an accountant reply with zero purchase basis, the farmer can
  later `set_tax_election` once machinery is bought.
- Negative: a consultation with a valid basis still cannot call
  `recordedTaxElectionAssetClass` to invent a class the farmer never chose.

## ACC-03 — High — Advice freshness is not enforced at the lender gate

**Where:** `src/farmbench/engine/consultation.ts#resolveProjectionArtifact`,
`#verifiedProjectionDocumentKeys`, `#consultationIsFresh`;
`src/farmbench/engine/lender.ts#lenderPackageStatus`; `finance-credit.ts`
`file_lender_package`.

**What current source does (source-verified):**
`requestConsultation` stamps `expiresYearIndex`/`expiresDay` at
`arrival + STALE_ADVICE_DAYS(90)`. `consultationAlerts` uses
`consultationIsFresh` and labels stale advice `expired`. But
`resolveProjectionArtifact` only checks
`request.deliverable.basisYearIndex === state.clock.yearIndex`; it never calls
`consultationIsFresh`. So a day-6 projection still satisfies
`file_lender_package` on day 300 (same year) while the observation says it
expired on day 96.

**Why it matters:** the spec requires freshness to be enforced rather than
assumed; the agent gets contradictory guidance and can rely on stale numbers.

**Fix:** add `consultationIsFresh(request, state.clock)` to the admission
condition in `resolveProjectionArtifact` (and defensively in
`verifiedProjectionDocumentKeys`), returning `null`/false for expired replies.
Optionally report the expiry in `file_lender_package`'s rejection.

**Regression scenarios:**
- Positive: a projection resolved 91 days ago is refused with a specific
  `MISSING_DOCUMENT`/`CONSULT_STALE`-style code and the agent can rebook.
- Negative: a freshly resolved projection (same year, within 90 days) still
  completes the package.

## ACC-04 — High — Ready-reply observation names the wrong enabling tool for finance advice

**Where:** `src/farmbench/engine/consultation.ts#consultEnablingTool`,
`#consultationAlerts`; `src/farmbench/engine/observe-views.ts`
(`consultationAlerts` spread); `src/farmbench/engine/observe-alerts.ts`
(`CONSULT_REPLY_READY` mapping).

**What current source does (source-verified):**
`consultEnablingTool` has special branches for `health` and `nutrition` only.
For `finance` the accountant's resolved suggestions fall through the crop
mapping:

- `change_plan` → `record_crop_plan`
- `no_action` → `none`
- `seek_second_opinion` → `manage_consultation action=resolve_second_opinion`

The right next step is to read the deliverable from
`manage_consultation action=status` and pass
`projectionArtifactId` to `file_lender_package`; the alert never names
`file_lender_package`.

**Fix:** add a `topic === 'finance'` branch to `consultEnablingTool`:
pending → `manage_consultation action=status`; resolved with a quality-passing
deliverable → `file_lender_package`; low quality → `manage_consultation
action=request` (or a documented recovery) rather than a crop tool.

**Regression scenarios:**
- Positive: for every accountant suggestion value, the published enabling
  tool is one of `manage_consultation`/`file_lender_package`, never
  `record_crop_plan`/`scout_field`.
- Negative: a crop consultation keeps its existing crop mapping.

## ACC-05 — Medium — The projection numbers are computed and discarded

**Where:** `src/farmbench/engine/consultation.ts#advanceConsultationNight`
(`buildCashFlowReport` usage), `ConsultationDeliverable`.

**What current source does (source-verified):**
The handler computes `const cashFlow = buildCashFlowReport(state.ledger)` and
uses only `cashFlow.postingCount > 0` for `grounding` and
`cashFlow.netCents >= 0` to choose `no_action`/`change_plan`. Neither the
report nor any bounded summary is persisted on the deliverable or returned by
`manage_consultation status`; the agent sees only `documentKey`, `quality`,
`basisDay`.

**Fix:** persist a bounded `projection` field on `ConsultationDeliverable`
(e.g. beginning/ending cash, net cents, shortfall) derived from the report and
return it on `status`/`consultationAlerts`. Keep it advisory and labelled
with its basis day.

**Regression scenarios:**
- Positive: `manage_consultation action=status` returns the projection numbers
  and the same artifact ID the lender gate resolves.
- Negative: a caller-supplied projection number cannot override the persisted
  value.

## ACC-06 — Medium — A low-quality accountant reply is a dead end after `resolve_second_opinion`

**Where:** `src/farmbench/engine/consultation.ts#advanceConsultationNight`,
`#resolveSecondOpinion`, `#resolveProjectionArtifact`; `MIN_PROJECTION_QUALITY`.

**What current source does (source-verified):**
`resolveSecondOpinion` supports `accountant: 'finance'` and writes
`secondOpinion.cleared`, but it does not change the consultation's
`deliverable.quality`. A reply whose `quality < 0.5` therefore remains
inadmissible to the lender gate even after a "cleared" second opinion. The
90-day duplicate-brief window also blocks the agent from re-asking the same
brief.

**Fix:** either (a) treat a cleared second opinion as enough to re-derive the
deliverable at a recalculated quality, or (b) return a specific code pointing
to rebooking with a new brief and allow a re-request of the same brief after a
low-quality reply. Document the recovery in `consultEnablingTool`.

**Regression scenarios:**
- Positive: a low-quality reply after a cleared second opinion either becomes
  usable or returns an explicit, recoverable code naming the next step.
- Negative: an unresolved low-quality reply remains inadmissible.

## ACC-07 — Medium — `prepaidApplied` in the accountant marker is not a prepayment

**Where:** `src/farmbench/engine/consultation.ts#advanceConsultationNight`
(`const prepaidApplied = Math.min(incomeCents, deductionsCents)`);
`src/farmbench/engine/tax.ts#postUnderpaymentPenalty`.

**What current source does (source-verified):**
`postUnderpaymentPenalty` parses the fifth `tax_filed` component as
`prepaidAppliedCents` and charges 500 bps on `due - prepaidAppliedCents`. The
accountant wrote `min(income, deductions)`, not the ledger's applied prepaid
tax (`taxPrepaidCents` / `prepaidTaxCents`). This makes any penalty computed
from the marker wrong (often zero).

**Fix:** compute from the same prepaid authority `file_tax_return` uses
(`taxPrepaidCents(state)`), or do not write a `tax_filed` marker at all
(ACC-01).

**Regression scenarios:**
- Positive: a marker written by the accountant with a known prepayment yields
  the same shortfall as `file_tax_return`.
- Negative: a marker with a non-numeric component is ignored/failed rather
  than silently used.

## ACC-08 — Low — `verifiedProjectionDocumentKeys` is production-dead but documented as the lender gate

**Where:** `src/farmbench/engine/consultation.ts#verifiedProjectionDocumentKeys`;
`lat.md/scheduler.md`; `file_lender_package`.

**What current source does (source-verified):**
`verifiedProjectionDocumentKeys` has no `src/` caller (only tests). The live
gate calls `resolveProjectionArtifact` inside `file_lender_package`. The doc
line in `scheduler.md` attributes the gate to the dead helper.

**Fix:** either use the helper as the single admission authority or update the
doc to point at `resolveProjectionArtifact`.

**Regression scenarios:**
- Positive: `verifiedProjectionDocumentKeys(state)` returns the same key set
  the live `resolveProjectionArtifact` path admits for a resolved reply.
- Negative: a stale or low-quality reply's key is rejected by both helpers.

## ACC-09 — Low — Insufficient-funds rejection lacks an enabling tool

**Where:** `src/farmbench/engine/consultation.ts#requestConsultation` (the
`INSUFFICIENT_FUNDS` branch); `src/farmbench/tools/registry/consultation.ts`
(request invoke maps failures to `{ specialistId }`).

**What current source does (source-verified):**
`requestConsultation` returns
`{ ok: false, state, code: 'INSUFFICIENT_FUNDS' }` with no data; the handler
returns `{ specialistId }`. Unlike `pay_estimated_tax` (which names
`borrow_operating_line` and `requiredCents`), the accountant client cannot see
the recoverable path from the rejection.

**Fix:** include `requiredCents` and `enablingTool: 'borrow_operating_line'`
in the rejection data and pass it through the handler.

**Regression scenarios:**
- Positive: a cash-poor request returns `INSUFFICIENT_FUNDS` with
  `requiredCents` == 20,000 and `enablingTool == 'borrow_operating_line'`.
- Negative: a funded request is unchanged.

## ACC-10 — Low — `taxDeliverables` are not validated by the consultation invariant

**Where:** `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState`.

**What current source does (source-verified):**
The invariant validates `deliverable`, `contractReview`, `secondOpinion`,
`expires*` and `adviceApplied`, but not the `taxDeliverables` array. A
malformed entry (wrong kind, bad document key, out-of-range quality) passes
the invariants, so a corrupted or legacy state is not caught at tick close.

**Fix:** validate each `taxDeliverables` entry's `kind`, `basisYearIndex`,
`basisDay`, `documentKey` prefix and `quality` range.

**Regression scenarios:**
- Positive: a malformed `taxDeliverables` entry fails `assertStateInvariants`.
- Negative: a valid resolved accountant reply passes.

## ACC-11 — Low — Booking after `close_period` in the same tick becomes a harness error

**Where:** `src/farmbench/engine/consultation.ts#requestConsultation` /
`#cancelConsultation` (`postLedgerEntry`); `src/farmbench/engine/ledger.ts`
(`closedAtTick` guard); `src/farmbench/runner/dispatcher.ts`
(`classifyToolError`).

**What current source does (source-verified):**
`postLedgerEntry` throws `TypeError` when `ledger.closed` and
`clock.ticks <= ledger.closedAtTick`. `classifyToolError` classifies an
unexpected `TypeError` as `HARNESS_ERROR`, so a same-tick
`close_period` → `manage_consultation request` is recorded as a harness fault
rather than a recoverable domain rejection.

**Fix:** pre-check the ledger watermark in `requestConsultation` /
`cancelConsultation` and return a specified code naming the next tick, or
classify the closed-ledger rejection as a domain error in the ledger seam.

**Regression scenarios:**
- Positive: booking in the same tick after `close_period` returns a
  non-harness rejection and leaves state unchanged.
- Negative: booking in the next tick succeeds.

---

## Implementation status (2026-12-31)

All eleven audit findings were implemented and verified against the current
`src/` tree. The original source-only audit text above is retained unchanged;
this section records what shipped and the evidence.

| ID | Severity | Status | Files / symbols changed | Regression evidence |
|---|---|---|---|---|
| ACC-01 | Critical | Implemented and verified | `src/farmbench/engine/consultation.ts#advanceConsultationNight` (non-authoritative `accountant_tax_preview:` record deliverable; tax deliverables no longer appended to `programsState.applications`) | `ACC-01` in `tests/unit/entity-readiness/contractors-accountant.test.ts`: no `tax_filed:`/`tax_election:` markers; day-300 `file_tax_return` returns `OK` and sets `finance.taxLastFiled`; accountant preview does not satisfy next-year `prior_year_tax_return` |
| ACC-02 | High | Implemented and verified | `src/farmbench/engine/consultation.ts#advanceConsultationNight`, `#ACCOUNTANT_ELECTION_RECOMMENDATION_PREFIX` (requires `eligibleSpendCents > 0` and `validateTaxElection` ok; non-authoritative prefix) | `ACC-02`: zero-basis reply has no election deliverable; `set_tax_election` succeeds after basis is recorded; election recommendation never locks `set_tax_election` |
| ACC-03 | High | Implemented and verified | `src/farmbench/engine/consultation.ts#verifiedProjectionDocumentKeys`, `#resolveProjectionArtifact` (both apply `consultationIsFresh`) | `ACC-03/ACC-08`: fresh day-50 projection accepted; day-100 projection rejected by both helpers and `file_lender_package` returns `MISSING_DOCUMENT` |
| ACC-04 | High | Implemented and verified | `src/farmbench/engine/consultation.ts#consultEnablingTool` finance branch points to `manage_consultation` / `file_lender_package` only | `ACC-04`: pending → status; passing reply → `file_lender_package`; seek-second-opinion → `resolve_second_opinion`; low-quality non-verification suggestion → `manage_consultation action=request`; existing F2 still passes |
| ACC-05 | Medium | Implemented and verified | `ConsultationDeliverable.projection` (`ConsultationProjection`), `src/farmbench/engine/consultation.ts#advanceConsultationNight`, `#consultationAlerts`; invariant check in `invariants-extra.ts#isValidProjection` | `ACC-05`: projection persisted with beginning/ending cash, net, shortfall; `manage_consultation action=status` returns the same numbers |
| ACC-06 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#resolveSecondOpinion` (cleared opinion upgrades a low-quality accountant deliverable and appends its projection key), `#requestConsultation` duplicate-brief bypass after low-quality reply | `ACC-06`: cleared second opinion makes the low reply admissible; uncleared roll stays inadmissible; same brief can be re-requested after low quality |
| ACC-07 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#advanceConsultationNight` uses `prepaidTaxCents(income, taxPrepaidCents(state))` | `ACC-07`: preview marker's applied prepayment equals the tax authority's calculation (50,000¢), not `min(income, deductions)` |
| ACC-08 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#verifiedProjectionDocumentKeys` (now freshness/year aware and used by `finance.ts` lender readout); admission aligned with `resolveProjectionArtifact` | `ACC-03/ACC-08` and existing `consultation-paid-readiness` F6 |
| ACC-09 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#requestConsultation` returns `requiredCents` and `enablingTool: 'borrow_operating_line'`; handler spreads data | `ACC-09`: cash-poor request returns `INSUFFICIENT_FUNDS` with `requiredCents: 20000` and `enablingTool: 'borrow_operating_line'` |
| ACC-10 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts#isValidTaxDeliverable`, `#isValidProjection`, `#assertConsultationState` | `ACC-10`: malformed taxDeliverables key and out-of-range quality throw `TypeError`; valid resolved reply still passes |
| ACC-11 | Low | Implemented and verified | Already fixed in current source: `src/farmbench/engine/ledger.ts` throws `PeriodClosedError`; `src/farmbench/tools/tool-codes.ts#classifyToolError` maps it to domain `PERIOD_CLOSED` (`harness: false`) | `ACC-11`: closed-ledger booking throws `PeriodClosedError` classified as `PERIOD_CLOSED`, non-harness; `period-close-watermark.test.ts` also passes |

Intentional behavior changes:

- Accountant tax/election deliverables are now advisory record payloads
  (`accountant_tax_preview:` / `accountant_election_recommendation:`) and do
  not modify `programsState.applications`; agents must still apply them through
  `file_tax_return` / `set_tax_election`.
- A cleared second opinion now raises the accountant projection quality, and a
  low-quality reply no longer blocks re-asking the same brief for 90 days.
- `manage_consultation action=status` and consultation alerts now include the
  persisted `deliverable.projection` block.
