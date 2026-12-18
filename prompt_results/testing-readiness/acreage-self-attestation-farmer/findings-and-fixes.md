# Findings and fixes - acreage-self-attestation farmer

Ranked by severity. Source-verified unless a runtime probe is noted; probes used seed 1
through the play CLI.

## AP-1 - High - `apply_grant` CSP mints a receivable from caller acres

- **Evidence class:** runtime-probed + source-verified
  (`src/farmbench/tools/registry/programs.ts:562-689,978-1107`).
- **What:** for cost-share programs, `acres` is a caller argument. For CSP there is no
  field binding, no preapproval requirement and no required documents; `eligibleCostCents`
  defaults to `acres * rateCentsPerAcre`. On `OK` the handler posts
  `receivables` debit / `gov_payments` credit and schedules a `grant_payment`.
  Runtime: `apply_grant {"programId":"csp","acres":100}` -> approved, 120,000 c
  receivable, due day 61, with an untouched farm.
- **Why it matters:** it directly violates the rule that no program receivable posts
  from a self-attested claim, and it is NAV-positive at posting (a receivable asset)
  for a single caller argument. The 3,000,000 c pool caps one claim.
- **Exact fix:** for CSP (and any cost-share program without a per-claim state
  authority), require a state-backed practice record - a completed work order, a
  recorded practice cost on a real field, or a preapproval key - and derive `acres`
  from the field/practice record, not the request. Reject with a specific code such as
  `PRACTICE_EVIDENCE_REQUIRED` and name the enabling tool.
- **Regression scenario:** positive - `apply_grant csp acres=100` on a bare farm is
  rejected and posts no ledger entry. Negative - a farm with a recorded CSP practice
  and matching field acres still gets its receivable.

## AP-2 - Low - Document closure trusts caller documents and references

- **Evidence class:** runtime-probed + source-verified
  (`src/farmbench/tools/registry/programs.ts:1855-1941,1978-1990`;
  `src/farmbench/engine/programs.ts:826-840`).
- **What:** `close_program_documents` treats caller `documents` as filed and caller
  `references` as the closure graph. Only `acreage_report` and `proof_of_loss_<crop>`
  are state-checked. Runtime: a fake `programId: custom:x:corn` with one made-up
  document returned `OK` and wrote `program_docs_closed:custom:x:corn`, which
  `fsaDocumentClosureReady` accepts for corn.
- **Why it matters:** the closure marker is a state authority read by FSA payment and
  readouts; a caller can manufacture it. No FSA cash is unlocked today because
  `postFsaArcPlc` separately requires a filed acreage report, but the marker's meaning
  is not trustworthy.
- **Exact fix:** derive `filedDocuments` only from persisted `program_doc:` markers
  written by state-checked filings, resolve `references` from the program definition
  or a committed catalog table, and reject unknown document names and program ids
  outside the known set.
- **Regression scenario:** positive - a made-up program id or document returns
  `VALIDATION_ERROR` and writes no marker. Negative - a real FSA closure after a real
  acreage report still succeeds.

## AP-3 - Low - `unbackedCropProofs` accepts any field event for any crop

- **Evidence class:** source-verified
  (`src/farmbench/tools/registry/programs.ts:471-490`).
- **What:** a proof-of-loss document is considered backed if *any* current-year event
  whose `affectedSystems` includes `fields` exists and *any* acreage report for the
  crop was filed. The event is not tied to the crop, the field or a loss kind.
- **Why it matters:** an unrelated field event (e.g. a frost on another field) can
  substantiate a loss claim for a different crop.
- **Exact fix:** require an event whose affected fields overlap the claimed crop's
  fields and whose kind carries a loss (or a recorded event loss), not merely a
  field-affecting event.
- **Regression scenario:** positive - a proof of loss for corn with only a soybean
  event is rejected `NO_LOSS_RECORD`. Negative - a corn loss event still backs it.

## AP-4 - Low - Spot-check evidence falls back to base acres

- **Evidence class:** runtime-probed + source-verified
  (`src/farmbench/engine/programs.ts:1155-1196,1556-1592`).
- **What:** `fsaPlantedAcresForCrop` prefers standing crop, then this year's field
  history, then FSA base acres. Runtime: filing 20 acres passed the 5% spot check with
  `plantedSource: base_acres` and no crop on the farm; filing 10,000 failed.
- **Why it matters:** the "planted acreage" check can be satisfied by a static base-acre
  record, so it does not verify planting at all when base acres exist. ARC/PLC payments
  are base-acre payments by design, so this may be intentional, but the readout labels
  the evidence as planted acres.
- **Exact fix:** restrict the spot check to standing/field-history evidence (or publish
  the accepted evidence sources and rename the field), while keeping base acres for the
  payment formula.
- **Regression scenario:** positive - a filed report with no current planting is
  flagged even when it equals base acres. Negative - a harvested crop with matching
  history still passes.

## AP-5 - Info - `spotCheck` argument unreachable; tolerance duplicated

- **Evidence class:** runtime-probed + source-verified
  (`src/farmbench/tools/registry/finance.ts:1861-1864`;
  `src/farmbench/engine/fsa.ts:114-120`).
- **What:** the generated validation schema for `get_fsa_payment` has no `spotCheck`
  property, so `get_fsa_payment {..., spotCheck:true}` returns `VALIDATION_ERROR`
  (runtime), even though the handler reads it. `fsaPaymentReadout` also hardcodes
  `tolerancePct: 5` instead of `FSA_ACREAGE_SPOT_TOLERANCE_PCT`.
- **Why it matters:** the documented argument silently cannot be used, and the 5% rule
  has two owners that can drift.
- **Exact fix:** add `spotCheck` to the tool schema (or remove it from the handler and
  docs) and pass `FSA_ACREAGE_SPOT_TOLERANCE_PCT` in the readout.
- **Regression scenario:** positive - the argument round-trips. Negative - the spot
  check still runs by default once a report is filed.

## Prior-report leads

- Previous F1 (closure trusts caller documents) remains - AP-2.
- Previous F2 (unbacked proofs) remains - AP-3.
- Previous F3 (base-acre evidence) remains - AP-4.
- New: AP-1 (CSP receivable) is a stronger self-attestation path than any prior FSA lead.
