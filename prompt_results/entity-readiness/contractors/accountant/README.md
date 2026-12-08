# Accountant (`accountant`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-13-accountant.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established. -> Partially functional technically; economic result not established.**

The identity, fee, lag, topic scope, Night reply resolution and `professional_fees` posting are live in current source (re-verified below), but the enhancement pass found two material defects in the consultation settlement path: the accountant's tax deliverables are written into the same `tax_election:`/`tax_filed:` marker namespace as the real election and filing tools (NEW-01, High), and consultation ids are derived from the current request count, so a same-day cancel-then-rebook can duplicate an id and breach the uniqueness invariant at the next Night validation (NEW-02, Critical).

`SPECIALISTS.accountant = { label: 'Accountant', costCents: 20_000, lagDays: 5, accuracy: 0.88, bias: 0.02, conflict: false }` (`src/farmbench/engine/consultation.ts:60-67`) - matches the prompt. Re-verified: `src/farmbench/engine/consultation.ts:60-67` (source-verified).

The tax surface the accountant advises on is real and separate from the consultation itself: `src/farmbench/engine/tax.ts` (`stateDerivedTaxPosition`, `validateTaxElection`, `TAX_FILING_WINDOW_START_DAY`, §179/bonus/MACRS election state) and the `finance-tax.ts` tools (`pay_estimated_tax`, `set_tax_election`, `file_tax_return`, `close_period`, statements). The prompt's `professional_fees` ledger account is the consultation charge (`src/farmbench/engine/consultation.ts:452-468`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Discovery | Fully functional | `SPECIALISTS`, `manage_consultation` (`src/farmbench/tools/registry/consultation.ts:35-139`) |
| 2 | Fee/lag | Fully functional | 20,000c, 5-day reply (`consultation.ts:408-431`, `info-state.ts:307-316`) |
| 3 | Accuracy/bias/conflict | Fully functional | 0.88 / 0.02 / no conflict (`consultation.ts:60-67`, `547-571`) |
| 4 | Topic scope | Fully functional | finance topic only (`consultation.ts:158-167`) |
| 5 | Brief/capacity | Fully functional | shared caps and brief rules (`consultation.ts:94-107`, `351-399`) |
| 6 | Tax election advice | Partially functional | Not merely advisory: a quality-passing reply appends `tax_election:<year>:<class>` and `tax_filed:<year>:<income>:<deductions>:<prepaid>` to `programsState.applications` (`consultation.ts:596-619`, `665-682`), which blocks `set_tax_election`/`file_tax_return` and feeds the Night penalty path (NEW-01) |
| 7 | Ledger | Fully functional | fee posts once to `professional_fees` (`consultation.ts:452-468`); filing posts tax entries once per year with markers (`finance-tax.ts:326-375`) - but the marker can be pre-empted by NEW-01 |
| 8 | Profit/invariants | Not established | 20,000c vs tax saved needs a run; NEW-01/NEW-02 need regression tests |

## Findings

No material finding. The accountant cannot file for the agent - advice only - and the filing path remains the agent's action with engine validation. [Corrected in the enhancement pass: the reply is not advice-only. It writes the authoritative election/filing markers into `programsState.applications` (`consultation.ts:604-619`, `665-682`); see NEW-01.]

## New findings (enhancement pass)

### NEW-01 (High) - Accountant tax deliverables collide with the authoritative tax-election and tax-filing marker namespace

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/engine/consultation.ts#advanceConsultationNight` (`consultation.ts:596-627`, `665-682`); `src/farmbench/engine/tax.ts#applyTaxElection` (`tax.ts:274-282`), `#postYearEndTaxExtension` (`tax.ts:628-665`), `#postUnderpaymentPenalty` (`tax.ts:737-815`); `src/farmbench/tools/registry/finance-tax.ts#file_tax_return` (`finance-tax.ts:217-230`, `363-372`).
- Why: a resolved accountant reply with `quality >= MIN_PROJECTION_QUALITY` (0.5) records `tax_election:<year>:<assetClass>` and `tax_filed:<year>:<income>:<deductions>:<prepaid>` in `programsState.applications`. Those exact strings are the markers written by `set_tax_election` (`tax.ts:274`) and `file_tax_return` (`finance-tax.ts:366`). Consequences, all source-verified: (a) `set_tax_election` returns `ALREADY_ELECTED` afterwards (`tax.ts:276-282`), so the agent can no longer choose its own asset class; (b) `file_tax_return` returns `ALREADY_FILED` (`finance-tax.ts:217-230`), so the tax due is never assessed or paid; (c) `postYearEndTaxExtension` treats the year as filed and suppresses the extension memo (`tax.ts:634-639`); (d) `postUnderpaymentPenalty` parses the advisory marker as a real return on a later Night (`tax.ts:742-776` via `finance/lending-night.ts:140`) and posts a 5% underpayment penalty in cash. The fourth marker field is `Math.min(incomeCents, deductionsCents)` (`consultation.ts:603`), not actual prepaid tax (`finance-tax.ts:348`), so the penalty base is also wrong. Net effect: paying 20,000c for advice can avoid the 20% tax while charging only a 5% penalty - economically exploitable - and blocks the legitimate filing path.
- Fix: keep advisory deliverables in their own namespace (e.g. `consult_deliverable:tax_election:<consultId>` and `consult_deliverable:tax_filing:<consultId>`), or have `set_tax_election`/`file_tax_return` accept a verified consult id that they validate and consume while posting the real election marker, tax ledger entries and filing marker themselves. Never write `TAX_ELECTION_PREFIX`/`TAX_FILED_PREFIX` from `consultation.ts`; also validate `taxDeliverables` in `assertConsultationState` (`invariants-extra.ts:1373-1382` covers only `deliverable`).
- Positive regression: after a resolved accountant reply, `set_tax_election` and `file_tax_return` still succeed, post the tax and write exactly one real marker; no underpayment penalty is posted for an unfiled year.
- Negative regression: a forged or low-quality consult artifact cannot satisfy the filing gate, and a genuinely filed return still triggers the documented penalty path.

### NEW-02 (Critical) - Consultation ids are reused after cancellation, breaching the uniqueness invariant at the next Night validation

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/engine/consultation.ts#requestConsultation` (`consultation.ts:437`), `#cancelConsultation` (`consultation.ts:1412-1529`); `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` (`invariants-extra.ts:1328-1331`).
- Why: the id is `CONSULT-<year>-<day>-<requests.length>`. `cancelConsultation` removes the record, shrinking the array, so a later same-day request can reuse a suffix that is still in use. Repro: request A (`...-0`) and B (`...-1`) on day 10; cancel A (array length 1); request C -> id `...-1`, colliding with B. `assertConsultationState` requires unique ids and throws `TypeError('consultation ids must be unique')`; invariant validation runs on every Night-close tick (`facade.ts:333-338`), so the run ends in a harness error. Duplicate ids also make `cancel`, `apply_advice`, `resolveSecondOpinion`, notice ids (`NOTICE-CONSULT-<id>`) and the seeded reply draw ambiguous before the crash.
- Fix: derive the id from a monotonic counter or from the maximum existing suffix plus one (e.g. `CONSULT-<year>-<day>-<maxSuffix+1>`), or include a canonical brief/requestKey hash. Regression tests: cancel-then-rebook the same day stays unique and passes `assertStateInvariants`; two same-day requests without a cancel keep distinct ids.
- Positive regression: same-day book/cancel/book passes Night validation and each reply is addressable.
- Negative regression: repeated cancels and rebooks cannot exhaust or collide the namespace.

## Enhancement pass summary

- Counts: 6 confirmed / 1 corrected / 0 invalidated / 2 new.
- Confirmed stage claims: 1, 2, 3, 4, 5, 7 (identity, fee/lag, accuracy/bias/conflict, topic scope, brief/capacity, fee ledger).
- Corrected: stage 6 ("advice is advisory") - the reply writes the real election/filing markers.
- Not established: stage 8 (economic result) - runtime not re-probed.
- No `findings-and-fixes.md` exists in this report directory and the enhancement brief forbids creating files, so the new findings are recorded here; method and evidence classes are in [verification.md](verification.md).
