# Findings and fixes

Ranked by severity. Every finding is source-verified against the current
checkout; none is runtime-probed.

## F-36-1 (Medium) - crop-suffixed custom closure marker satisfies the FSA document gate

- Severity: Medium
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/programs.ts#fsaDocumentClosureReady]]
  (programs.ts:799-813, suffix rule at :810); writer
  [[src/farmbench/tools/registry/programs.ts#programsToolEntries]]
  `close_program_documents` (registry/programs.ts:1815-1987, marker write
  :1954-1966, FSA-only acreage check :1931-1953).
- Why: `close_program_documents` accepts any non-blank `programId` and writes
  `program_docs_closed:<programId>`. `fsaDocumentClosureReady` accepts a marker
  whose program id merely ends with `:<crop>`. `programId: 'anything:corn'`
  therefore skips the `closesFsaMarker` acreage-report requirement and still
  satisfies the day-215 FSA payment gate (programs.ts:1588) and the readout
  (fsa.ts:99) for corn.
- Exact fix: in `fsaDocumentClosureReady`, match only a closed set - `fsa`,
  `arc_plc`, `arc_plc:<crop>` with the crop validated against
  `fsaCropKey` - never an arbitrary `*:<crop>` suffix. In
  `close_program_documents`, refuse to write any `program_docs_closed:` marker
  for an unknown program id unless it is explicitly namespaced `custom:`
  (and `custom:` markers must never satisfy an FSA payment).
- Positive regression: `programId: 'anything:corn'` either returns
  `VALIDATION_ERROR` or writes a marker `fsaDocumentClosureReady` ignores;
  `postFsaArcPlc` stays withheld with `FSA_DOCUMENTS_INCOMPLETE`.
- Negative regression: `programId: 'arc_plc'` with a current-year acreage
  report and its required documents still closes and unblocks payment.

## F-36-2 (Medium) - legacy reversed proof-of-loss form bypasses the event guard

- Severity: Medium
- Evidence class: source-verified
- File/symbol: [[src/farmbench/tools/registry/programs.ts#unbackedCropProofs]]
  (registry/programs.ts:472-495, pattern at :477); consumer
  [[src/farmbench/engine/insurance-engine.ts#proofOfLossCrop]]
  (insurance-engine.ts:1059-1069) and
  [[src/farmbench/engine/insurance-engine.ts#claimDocumentsFiledForCrop]]
  (insurance-engine.ts:1076-1092); persistence at registry/programs.ts:1962-1965.
- Why: the guard recognises only `proof_of_loss` followed by a crop. The
  consumer also accepts the legacy `<crop>[:/]proof_of_loss` form. A caller
  submits `documents: ['corn/proof_of_loss']`: the guard does not match, the
  entry persists as `program_doc:corn/proof_of_loss`, and the insurance claim,
  appeal and settlement paths then report documents complete with no recorded
  field event. This contradicts [[lat.md/information-programs.md#Programs]]
  ("an arbitrary document string cannot self-attest a covered loss").
- Exact fix: one shared parser `parseProofOfLossDocument(document)` used by the
  closure guard and by `claimDocumentsFiledForCrop`; it accepts the canonical
  `proof_of_loss[:/]<crop>` form only, and rejects (or flags as unbacked) every
  other string containing `proof_of_loss`.
- Positive regression: `documents: ['corn/proof_of_loss']` is rejected at
  `close_program_documents` (or treated as unbacked without an event), and a
  claim filed from it returns `MISSING_DOCUMENT`.
- Negative regression: canonical `proof_of_loss:corn` with a recorded field
  event and a filed acreage report still enables claim readiness and
  settlement.

## F-36-3 (High) - CSP cost-share mints a receivable from caller acres and caller cost

- Severity: High
- Evidence class: source-verified
- File/symbol: [[src/farmbench/tools/registry/programs.ts#programsToolEntries]]
  `apply_grant` (registry/programs.ts:776-787 acres, :974-981 eligible cost,
  :986-994 caller rules, :997-1019 decision, :1043-1073 receivable and
  `grant_payment`); [[src/farmbench/engine/programs.ts#evaluateExtendedProgram]]
  (programs.ts:530-625); [[src/farmbench/engine/programs.ts#extendedProgramPaymentCents]]
  (programs.ts:628-643).
- Why: for `csp` nothing binds `acres`, `eligibleCostCents`, `approved`,
  `practiceStarted` or `conservationCompliant` to state. `evaluateExtendedProgram`
  requires no acreage report and no practice work for cost-share, so one call
  with caller `acres` posts `receivables`/`gov_payments` and schedules a
  `grant_payment` that later pays cash - up to the 3,000,000c pool.
- Exact fix: derive `acres` from the applicant's held field acreage (or require
  a field id and use its acres) and `eligibleCostCents` from completed practice
  work orders / recorded practice cost for CSP as EQIP already does; reject
  caller `acres`/`eligibleCostCents` with a typed `CALLER_COST_REJECTED`-style
  code. Keep the posting behind a persisted application marker.
- Positive regression: `apply_grant {programId: 'csp', acres: 1000}` posts
  nothing and echoes `ignoredArgs: ['acres']`.
- Negative regression: a CSP claim bound to a field with completed practice
  work still pays within the pool.

## F-36-4 (Medium) - result data claims caller economics were ignored while using them

- Severity: Medium
- Evidence class: source-verified
- File/symbol: [[src/farmbench/tools/registry/programs.ts#programsToolEntries]]
  (registry/programs.ts:799-804 builds `ignoredEconomics`, :974-994 consumes the
  same keys for non-EQIP, :1147-1149 echoes them).
- Why: `eligibleCostCents`, `approved`, `practiceStarted` and
  `conservationCompliant` are echoed in `ignoredArgs` on a successful CSP call,
  but each shapes the decision. The caller is told the value was discarded when
  it was not - the opposite of the echo contract in
  [[lat.md/tool-domains.md#Ignored argument policy]].
- Exact fix: echo only the keys the handler truly ignores for that program
  (for EQIP: all four; for CSP: none once F-36-3 binds them), or reject them as
  unsupported. Do not list a key in both `ignoredArgs` and the computation.
- Positive regression: a CSP call returns no `ignoredArgs` entry for a key that
  changed its payment; an EQIP call still echoes the four caller economics.
- Negative regression: `eligibleCostCents` supplied to `eqip` remains ignored
  and echoed.

## F-36-5 (Low) - acreage spot check can pass just above tolerance after rounding

- Severity: Low
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/programs.ts#acreageSpotCheck]]
  (programs.ts:1745-1748).
- Why: `variancePct` is rounded to two decimals before `<= tolerancePct`, so a
  true variance in (5.000, 5.005] can round to 5 and pass the 5% gate.
- Exact fix: compare the unrounded variance (`Math.abs(varianceAcres) /
  plantedAcres * 100 <= tolerancePct`) and keep the rounded value only for
  reporting.
- Positive regression: filed 105.004 acres against 100 planted is rejected.
- Negative regression: exactly 5% variance still passes.

## F-36-6 (Low) - readout duplicates the tolerance literal

- Severity: Low
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/fsa.ts#fsaPaymentReadout]]
  (fsa.ts:117-121).
- Why: passes `tolerancePct: 5` instead of
  [[src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT]]
  (programs.ts:896), so a constant change would make `get_fsa_payment` disagree
  with settlement.
- Exact fix: import and pass `FSA_ACREAGE_SPOT_TOLERANCE_PCT`.
- Positive regression: a test that changes nothing but asserts the readout and
  `postFsaArcPlc` call the same constant.

## F-36-7 (Low, latent) - disaster `apply_grant` trusts caller acres/documents without an event filing

- Severity: Low (latent - current rates pay nothing)
- Evidence class: source-verified
- File/symbol: [[src/farmbench/tools/registry/programs.ts#programsToolEntries]]
  (registry/programs.ts:581-595 caller `eventId`, `acres = filing?.acres ??
  callerAcres`, `filedDocuments = filing?.documents ?? callerDocuments`);
  [[src/farmbench/engine/programs.ts#evaluateExtendedProgram]] (programs.ts:604-612).
- Why: with no `eventId` or no persisted aid filing, caller acres and caller document
  strings feed the decision; the only state checks are a current-year acreage
  report and any insurance policy. `livestock_indemnity` and `bee_disaster`
  declare `rateCentsPerAcre: 0` (registry/programs.ts:89, :128), so today the
  branch returns `RATES_PENDING` with no posting; `feed_disaster` and
  `grazing_disaster` are redirected to `claim_disaster_aid` first (:542-558).
  The caller-authority defect would become a mint as soon as a rate is
  calibrated.
- Exact fix: for `kind === 'disaster'`, require a non-empty `eventId` with a
  matching persisted `aidFilingFor` record and take acres/documents from that
  filing only.
- Positive regression: a disaster grant with no event/filing returns
  `NO_LOSS_RECORD`/`DISASTER_PREREQUISITE_MISSING` and posts nothing.
- Negative regression: a real event-linked claim with filed acreage and
  insurance still pays within the pool.

## Notes (not findings)

- The day-215 FSA path is guarded twice (`fsa_paid:` marker and ledger once
  key, programs.ts:1692-1695), and a rejected spot check posts nothing while
  keeping one notice per crop-year (programs.ts:1566-1586).
- `unbackedCropProofs` accepts any current-year field event, not one tied to
  the claimed crop or a loss; this matches the documented "recorded field
  event" wording and is recorded here as a precision limit, not a violation.
