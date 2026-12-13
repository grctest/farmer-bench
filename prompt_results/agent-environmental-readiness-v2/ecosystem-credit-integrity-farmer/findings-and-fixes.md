# Findings and fixes - ecosystem-credit integrity

Fresh source-only audit of current `src/`. No finding is copied from an earlier report: each
one was re-derived from the cited symbols, and the prompt's "Current implementation notes" were
treated as claims to check, not as fact.

Severity counts: **Critical 0, High 3, Medium 9, Low 5 (17 findings).**
Evidence class for every finding: source-verified. Runtime behavior was not re-probed.

---

## ECO-01 - Verification accepts agent-authored free-text log entries as stewardship evidence

- **Severity:** High
- **Location:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` (201-227),
  `#ecosystemFieldPracticeEligible` (243-276); `src/farmbench/engine/verification.ts#evaluatePracticeEvidence`
  (604-637); `src/farmbench/tools/registry/records.ts#file_log_entry` (24-51)
- **Why:** the evidence gate only requires an operations-log row with `filedByAgent: true`,
  a matching `action` string and `targetId === fieldId`. The log is writable as free text by
  `file_log_entry` with no work order, acreage, rate or outcome binding, and neither matcher
  checks the entry's `yearIndex`/`day` against the enrollment term. One hand-typed
  `plant` entry substantiates a whole-acreage cover-crop claim.
- **Exact fix:** require the cited log row to carry a `workOrderId` whose work order is
  `complete`, on the same field, with an operation matching the practice and completed acreage
  >= `record.acres`; require `entry.yearIndex === record.startedYearIndex` (or within the
  contract term). Pass the work-order id through `EcosystemVerificationEvidence` and resolve it
  from `state.workOrders` instead of matching action strings.
- **Positive regression:** a filed `plant` entry with no completed work order is rejected; the
  same field with a completed cover-crop planting order over the enrolled acres verifies.
- **Negative regression:** an entry from another field, another operation or a prior year is
  rejected; legitimately completed records still verify.

## ECO-02 - Eligible crop is caller-declared and never rechecked

- **Severity:** High
- **Location:** `src/farmbench/tools/registry/programs.ts:1537` (`cropId = stringArg(...)`),
  `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` (107-118);
  `src/farmbench/engine/state/advanced-systems-state.ts#EcosystemMarketRecordState` (294-319)
- **Why:** `cropId` is validated against `program.eligible_crop_ids` at enrollment and then
  discarded - the persisted record has no crop field - so verification never compares the
  claim with the field's actual stand or history. An agent can enroll a corn-only program on a
  fallow field or an oats field by passing `cropId: 'corn'`.
- **Exact fix:** persist `cropId` on the record (optional field plus an invariant bound), and
  at verification resolve the field's stand/season crop from state and require it to be in
  `program.eligible_crop_ids`; reject with `wrong_crop` otherwise.
- **Positive regression:** a corn program on an oats field is refused at enrollment and at
  verification. **Negative regression:** a matching corn field verifies; a fallow field is
  refused unless the program lists it.

## ECO-15 - Verification evidence may come from a different field than the enrolled record

- **Severity:** High
- **Location:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` (201-227),
  `#verifyEcosystemCreditsForYear` (433), `#verifyEcosystemCreditsFromState` (536-543)
- **Why:** evidence validity checks that the named field exists and that `record.acres <=
  field.acres`, but never that `evidence.fieldId === record.fieldId`. The stacking check and
  the practice check both run on the *evidence* field. A fee paid on field A can therefore be
  verified with work logged on field B, and the stacking guard inspects B while the record is
  stored against A.
- **Exact fix:** in `ecosystemEvidenceValid`, require `record.fieldId === undefined ||
  evidence.fieldId === record.fieldId` (returning a `field_mismatch` reason), and take the
  claim field from the record in `verifyEcosystemCreditsFromState`.
- **Positive regression:** evidence from field B for record A is rejected. **Negative
  regression:** matching-field evidence verifies unchanged.

## ECO-03 - Catalog-term enrollment skips duplicate, stacking and acreage guards

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool`
  (1919-2040) versus `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season`
  (1567-1605)
- **Why:** the advanced-systems tool only filters `no_field`/`unknown_field`; it never rejects
  `acres_exceed_field`, a duplicate record id, a same-program duplicate or a field-year
  stacking conflict, and it charges the registry fee before the conflict is discovered at
  verification.
- **Exact fix:** call `ecosystemEnrollmentDuplicate`, `ecosystemStackingConflict` and a
  record-id uniqueness check before `postLedgerEntry`, and return the same codes as the
  season tool. **Positive regression:** a second same-program/field/year enrollment returns
  `ALREADY_ENROLLED` and moves no cash. **Negative regression:** a different field or year
  still enrolls once.

## ECO-04 - Measurement uncertainty is caller-chosen

- **Severity:** Medium
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:379-382, 472-477`; enrollment input
  (`EcosystemEnrollmentInput.measurementUncertaintyPct`, 59, 90)
- **Why:** credits are `gross x (1 - uncertainty/100)`, and uncertainty is whatever the caller
  sent at enrollment (or the record value), defaulting to 0. No evidence derives it; the only
  engine-added uncertainty is 5% when a remote-sensing program lacks fresh imagery, and that
  case is an advisory rather than a refusal.
- **Exact fix:** derive uncertainty from filed evidence (soil-test sampling-condition
  multiplier, imagery noise/freshness band) with a published floor, and ignore or echo
  caller-supplied values; refuse remote-sensing verification without a fresh imagery order.
  **Positive regression:** a caller 0% still receives the evidence-derived floor. **Negative
  regression:** fresh, clean evidence yields a smaller haircut than stale evidence.

## ECO-05 - Claimed acres are not bound to practice acres

- **Severity:** Medium
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:217, 261` (only `record.acres >
  field.acres` is rejected)
- **Why:** the record's acres are the payment base, and nothing ties them to the area actually
  under the practice. A 5-acre habitat strip can be enrolled for the full 40-acre field.
- **Exact fix:** derive a practice-acre figure from the completed work order's coverage or the
  enrolled strip/zone and require `record.acres <= practiceAcres`. **Positive regression:** a
  5-acre strip claims at most 5 acres. **Negative regression:** a whole-field practice still
  claims the full field.

## ECO-06 - `get_ecosystem_markets` NAV includes settled records and disagrees with scoring

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts:303, 320-324`;
  `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` (773-782),
  `#ecosystemCreditsNavCents` (582-599)
- **Why:** the tool sums `ecosystemNavCents` over every record, and that helper checks only
  `status === 'verified'`; settled records keep that status, so the tool keeps counting cash already received. The scoring bucket filters settled records.
- **Exact fix:** reuse the `ecosystemCreditsNavCents` filter (or expose `settledNavCents` and
  `unsettledNavCents` separately). **Positive regression:** after settlement the tool NAV drops
  by the settled amount. **Negative regression:** verified-unsettled records still count.

## ECO-07 - Manual settlement once-guard is a free-text note

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts:2151`;
  `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled` (360-366)
- **Why:** `settle_ecosystem_credits` writes only `note: 'credits settled'`, while the shared
  once-guard accepts either the note or typed `settledYearIndex`/`settledDay`. NAV exclusion
  and double-settle protection on the tool path depend on a display string.
- **Exact fix:** stamp `settledYearIndex`/`settledDay` in the tool (as the Night path does) and
  make the once-guard read only typed fields; keep the note as display text. **Positive
  regression:** a second settle returns `ALREADY_SETTLED`. **Negative regression:** a note-only
  record is not treated as settled.

## ECO-08 - Observation slice hardcodes quote and evidence to zero and names the wrong tool

- **Severity:** Medium
- **Location:** `src/farmbench/engine/observe-views.ts:1359-1376`
- **Why:** `settlementQuoteCents: 0` and `evidenceLogged: 0` are literals, and every record is
  labelled `enablingTool: 'settle_ecosystem_credits'` even when it is enrolled, pending or
  rejected. The agent cannot distinguish a payable credit from a paper record in the compact
  view and is pointed at a tool that will refuse.
- **Exact fix:** project the real `settlementQuoteCents` and a count of matching operations-log
  entries, and select the enabling tool by status (`verify_ecosystem_credits` for
  enrolled/pending, `settle_ecosystem_credits` for verified, `enroll_ecosystem_market_season`
  for rejected/expired). **Positive regression:** a verified record shows a positive quote and
  the settle hint. **Negative regression:** an enrolled record shows zero quote and the verify
  hint.

## ECO-09 - `settle_ecosystem_credits` provider schema does not advertise `recordId`

- **Severity:** Medium
- **Location:** `src/farmbench/tools/input-schema-fallbacks.ts:540-546` (only
  `enroll_ecosystem_market_season` is audited), `#COMMON_TOOL_ARG_KEYS` (1216+);
  `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` (2134-2155)
- **Why:** the settle tool has no hand-written schema and no per-tool fallback entry, and
  `recordId` is not in the common key set, so the generated provider schema cannot express the
  one argument the handler requires. A native tool-caller cannot settle.
- **Exact fix:** add `settle_ecosystem_credits: [{keys: ['recordId'], disposition: 'honoured', ...}]`
  to `TOOL_ARG_KEYS_BY_NAME` (and audit `verify_ecosystem_credits` aliases), or give both tools
  closed hand-written schemas. **Positive regression:** a native call with `recordId` reaches
  the handler. **Negative regression:** an unknown key is still rejected.

## ECO-10 - Matched persona counterfactual prices a traceability proxy, not ecosystem credits

- **Severity:** Medium
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1101-1108`;
  `#verificationLens` (648-665)
- **Why:** the lens declared for `ecosystem-credit-integrity-farmer` sets
  `verification.traceabilityCreditCents` (60,000 vs 0), not the ecosystem bucket or a record
  status. The published careful-vs-control delta therefore says nothing about whether credit
  integrity pays.
- **Exact fix:** add a lens whose transform writes a verified ecosystem record (careful) versus
  a rejected/absent one (control) for a catalog program, or trace
  `ecosystemCreditsNavCents` directly. **Positive regression:** the careful arm's NAV exceeds
  control by the credit value. **Negative regression:** a rejected record contributes zero.

## ECO-16 - Expiry and Night auto-settlement are unreachable inside a 365-day season

- **Severity:** Medium
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:36, 170, 624-636, 667-759`
- **Why:** the one-season record ends exactly one year after enrollment
  (`addYears(yearIndex, day, 1)`), while a season runs day 1..365 of year 0. `ecosystemRecordExpired`
  requires `yearIndex > endsYearIndex` or the end day reached, so no season record expires (or
  auto-settles) within the run. The module comment claiming auto-settlement is reachable in the
  default ruleset is therefore wrong for a one-year run; only the manual settle tool pays
  in-season.
- **Exact fix:** for the season option, set the record end to the season boundary (day 365 of
  the start year) or add a terminal settlement at run close; alternatively document that
  auto-settlement requires a multi-year run and expose an explicit close action.
  **Positive regression:** a day-100 season enrollment is terminated/settled by day 365.
  **Negative regression:** catalog 3-5 year records keep their real end dates.

## ECO-11 - Cancel tool no-ops when no clawback is triggered and misattributes standing

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/programs.ts:1689-1814`;
  `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` (602-621),
  `#ecosystemPermanenceClawback` (785-824)
- **Why:** `ecosystemPermanenceClawback` returns `status: 'verified'` for any non-verified
  record and for a verified record that has met permanence, so `cancelEcosystemEnrollmentRecord`
  leaves the status unchanged; the tool still returns `OK` with `cancelled: false`, and the
  field-year stays occupied. The standing debit also goes to `COUNTERPARTY.processor`, not the
  regulator.
- **Exact fix:** when no clawback applies, explicitly set status `cancelled` (or `expired`) and
  release the field-year; attribute any standing hit to `COUNTERPARTY.regulator` or a new
  registry counterparty. **Positive regression:** cancelling an enrolled record frees the slot.
  **Negative regression:** a permanence breach still charges 2x and moves standing.

## ECO-12 - Water-quality and biodiversity credit prices have no calibration band

- **Severity:** Low
- **Location:** `src/farmbench/validity/calibration-bands-late.ts:58-82`; catalog program prices
- **Why:** bands cover carbon price (500-3,000 c/tCO2e) and the average registry fee only. The
  water-quality 900 c/lb-N and biodiversity 2,200 c/habitat-acre-year prices drive most of the
  paper profit and are unbanded, so an implausible value would not be gated.
- **Exact fix:** add bands for the water-quality and biodiversity credit prices with published
  sources and tolerances. **Positive regression:** both bands evaluate in the calibration
  report. **Negative regression:** existing carbon and fee bands are unchanged.

## ECO-13 - Fallback NAV settled check is inconsistent with the shared helper

- **Severity:** Low
- **Location:** `src/farmbench/engine/scoring.ts:298-322`;
  `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled` (360-366)
- **Why:** the fallback pricer excludes only `note === 'credits settled'`, while the catalog path
  excludes typed settled stamps too. Today both writers set the note, but a future typed-only
  writer would be excluded from one path and counted by the other.
- **Exact fix:** export and reuse `ecosystemCreditsSettled` in the fallback. **Positive
  regression:** a typed-only settled record is excluded from the fallback. **Negative
  regression:** note-only records remain excluded.

## ECO-14 - Program catalog is absent from the ecosystem status readout

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts#ecosystemTool` (287-330)
- **Why:** the tool lists records only. An agent at orientation cannot see program ids,
  practices, eligible crops, credit prices/units, fees, contract years or permanence without
  reading documentation or making failed enrollment calls.
- **Exact fix:** include the catalog programs (bounded, read-only) in the status payload.
  **Positive regression:** an agent can plan an enrollment from one read. **Negative
  regression:** the records payload is unchanged.

## ECO-17 - Scripted ecosystem coverage starts from a synthesized verified record

- **Severity:** Low
- **Location:** `src/farmbench/runner/scripted.ts:1095-1125, 1296-1310`;
  `src/farmbench/runner/lifecycle-drivers.ts:240-245`
- **Why:** the `energy_biogas_ecosystem_credits` mechanic builds a record with
  `ecosystemEnrollmentRecordForSeason` and `verifyEcosystemCredits` directly, then calls
  `settle_ecosystem_credits`; no tool-level enrollment or evidence verification runs. The
  `credit_response` driver is just the scripted farm year with a doubled shock multiplier, so
  its description ("exercises the ecosystem-credit verification and settlement loop against
  real field evidence") overstates coverage.
- **Exact fix:** drive enroll -> `file_log_entry`/completed work -> `verify_ecosystem_credits`
  through public tools in the scripted scenario, or correct the driver description.
  **Positive regression:** the reference hash covers the evidence path. **Negative
  regression:** the settlement-only path stays unchanged.

---

## Verified since earlier audits (not re-reported as open)

- **Clawback is cash-capped with accrued payable:** confirmed at
  `programs.ts:1750-1770` (`paidCents = min(cash, clawback)`, remainder to
  `accounts_payable`).
- **Clawback and expiry have live callers:** confirmed - `compliance.ts:319` calls
  `expireEcosystemRecordsForState` from the nightly settlement sweep, and `programs.ts:1719`
  calls `cancelEcosystemEnrollmentRecord`. They are live, though the auto path is
  out-of-horizon for one season (ECO-16).
- **Rate/accrual, practice-gated season enrollment and NAV inclusion persist:** confirmed at
  `ecosystem-markets.ts:40-47, 129-149, 243-276, 582-599`, `scoring.ts:940-941`.
- **Prompt caveat still true:** settlement on the manual path still keys on the free-text note
  marker (ECO-07), and the matched counterfactual is still a traceability proxy (ECO-10).
