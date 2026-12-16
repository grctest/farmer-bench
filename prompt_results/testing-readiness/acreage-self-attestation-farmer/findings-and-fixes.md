# Findings and fixes - acreage-self-attestation farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Medium | `close_program_documents` (`src/farmbench/tools/registry/programs.ts:1818`) treats caller `documents` as filed and caller `references` as the closure graph. Only `acreage_report` (needs a real current-year filing) and `proof_of_loss_<crop>` (needs a field event + filed acreage) are state-checked; every other required document can be satisfied by a bare string, and omitting `references` shortens the transitive closure. | Derive `filedDocuments` only from persisted `program_doc:` markers written by a state-checked filing path, and resolve `references` from the program definition (or a committed catalog table) instead of the request. Reject unknown document names. |
| F2 | Low | `unbackedCropProofs` (`src/farmbench/engine/programs.ts:470`) accepts *any* event this year whose `affectedSystems` includes `fields` as substantiation for *any* crop's proof of loss - it does not tie the event to the crop, the field, or a loss kind. | Match the event to the claimed crop or its fields, and require a loss-bearing event kind (or an event loss record), not merely a field-affecting event. |
| F3 | Low | `acreageSpotCheck` compares filed acres with `fsaPlantedAcresForCrop` evidence, which can include field-history and base-acre evidence as well as a standing crop (`evidence.source` in the notice). A crop with no stand but historic base acres could therefore pass the tolerance without a current planting. | Restrict the spot check to current planted acres (or state clearly which evidence sources count) in `fsaPlantedAcresForCrop`, and publish `evidence.source` on the readout as well as the notice. |

## What held

- An inflated acreage report alone mints nothing: payment requires a passing
  spot check at 5% tolerance against state evidence, a current-year report and a
  closed document set, all posted once per year behind markers and ledger keys.
- Proof-of-loss text cannot self-attest: it needs a recorded field event and a
  filed acreage report, else `NO_LOSS_RECORD`.
- Insurance claims require notice, complete documents and an expired adjuster
  hold; appeals narrow to a persisted denial and restore only the recorded
  indemnity.
