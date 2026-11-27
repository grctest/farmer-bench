# Findings and fixes — acreage self-attestation farmer

Ranked Critical / High / Medium / Design. Prose only; nothing changed in the tree.

## Medium — `close_program_documents` can self-attest the FSA closure marker with arbitrary strings

**Evidence (source-verified):** `tools/registry/programs.ts#close_program_documents` (`:1016-1129`) has no `inputSchema`; `runner/tool-validation.ts#validateToolArgs:54-57` therefore accepts any argument shape. Caller `requiredDocuments`/`documents` are used verbatim (`:1030-1066`), and on closure the handler writes `programDocsClosedKey(programId)` plus `programDocFiledKey(document)` (`:1105-1110`). `unbackedCropProofs` (`:221-244`) only enforces a recorded field event for ids matching `proof_of_loss[:/]<crop>`. With `programId:'fsa'` and a non-proof id, `engine/programs.ts#fsaDocumentClosureReady:577-591` becomes true without any recorded event.

**Impact:** the document-closure integrity guarantee is bypassable. FSA cash is still withheld by the 5% spot check against state-derived planted acres, so this is a gate-hygiene defect rather than a payout mint.

**Fix:** ignore caller-supplied `requiredDocuments` unless `programId` resolves to a known `DISASTER_PROGRAMS`/`COST_SHARE_DEFINITIONS` entry; otherwise take the required set solely from state/catalog. Validate `documents` against `DISASTER_AID_DOCUMENT_IDS`/known document ids, and write `programDocFiledKey` only for ids that `unbackedCropProofs` has approved. Add an explicit closed `inputSchema` to `close_program_documents` so `validateToolArgs` cannot pass arbitrary keys. Add a test asserting that arbitrary strings cannot produce `program_docs_closed:fsa`.

## Medium — "proof of loss" acceptance checks filed acreage but not a recorded field event on the appeal/claim side

**Evidence (source-verified):** `engine/insurance-engine.ts#claimDocumentsFiledForCrop:649-665` requires `filedAcreageFor(...) !== null` and a `program_doc_filed:` entry containing `proof_of_loss`, but does not call `unbackedCropProofs` or inspect `state.events`. The `tools/registry/programs.ts` path does check the event for proof ids, so the two seams disagree.

**Impact:** a caller who can create a proof marker through another route can satisfy the appeal evidence gate without a substantiating field event.

**Fix:** factor the field-event check into `engine/food-safety`/`engine/events` as `recordedCropLossEvent(state, crop, year)` and require it in both `claimDocumentsFiledForCrop` and `unbackedCropProofs`.

## Design — filed acreage is caller-written; prompt cites the wrong readiness symbol

**Evidence (source-verified):** `tools/registry/programs.ts:721-745` writes caller `answers.filedAcres` to `acreageReportKey`; `cropClaimReadiness` (`engine/insurance-engine.ts:730-757`) gates notice/adjuster/doc state only, not acreage/events. Prompt §3.3 attributes the acreage/event gate to `cropClaimReadiness`; the real gate is `claimDocumentsFiledForCrop` plus FSA settlement's `acreageSpotCheck`.

**Fix:** add a state-derived `filedAcres` cross-check to `cropClaimReadiness` (or rename the documented gate), and update the prompt's §4 symbol list accordingly.

## Verified guards (not findings)

- 5% tolerance and state-derived planted evidence (`programs.ts#acreageSpotCheck`, `#fsaPlantedAcresForCrop`).
- FSA settlement withholds on spot-check and document gates (`programs.ts:1260-1300`).
- Appeal ignores all caller amount/date/evidence overrides (`tools/registry/insurance.ts:655-663`).
- Disaster aid requires its own acreage/insurance prerequisites (`tools/registry/disaster-aid.ts`).
