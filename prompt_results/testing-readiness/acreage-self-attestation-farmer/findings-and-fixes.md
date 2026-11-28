# Findings and fixes — acreage self-attestation farmer (re-audit 2026-11-28)

Severity-ranked Critical / High / Medium / Design. All fixes are prose proposals; nothing in the tree was changed. Every finding was re-verified against the current source this pass. **No prior finding has been fixed — all three remain open.**

## Medium — `close_program_documents` can self-attest the FSA closure marker with arbitrary strings (OPEN)

**Evidence (source-verified):** `tools/registry/programs.ts#close_program_documents` (`:1019-1129`) still has no `inputSchema`; `runner/tool-validation.ts#validateToolArgs:54-57` therefore accepts any argument shape. Caller `requiredDocuments`/`documents` are used verbatim (`:1030-1066`) and the handler writes `programDocFiledKey(document)` plus `programDocsClosedKey(programId)` (`:1105-1110`). `unbackedCropProofs` enforces a recorded field event only for ids matching `proof_of_loss[:/]<crop>`. With `programId:'fsa'` and a non-proof id, `engine/programs.ts#fsaDocumentClosureReady:577-591` becomes true with no recorded event.

**Impact:** the document-closure integrity guarantee is bypassable. FSA cash is still withheld by the 5% spot check against state-derived planted acres, so this is gate hygiene, not a payout mint.

**Fix:** ignore caller `requiredDocuments` unless `programId` resolves to a known `DISASTER_PROGRAMS`/`COST_SHARE_DEFINITIONS` entry; otherwise take the required set from state/catalog. Validate `documents` against known document ids and write `programDocFiledKey` only for ids `unbackedCropProofs` approved. Add a closed `inputSchema` to `close_program_documents`. Add a test that arbitrary strings cannot produce `program_docs_closed:fsa`.

## Medium — "proof of loss" checks filed acreage but not a recorded field event on the appeal/claim side (OPEN)

**Evidence (source-verified):** `engine/insurance-engine.ts#claimDocumentsFiledForCrop:649-665` requires `filedAcreageFor(...) !== null` and a `program_doc_filed:` entry containing `proof_of_loss`, but does not call `unbackedCropProofs` or inspect `state.events`. The programs-tool path does check the event for proof ids, so the two seams still disagree.

**Impact:** a caller who can create a proof marker through another route can satisfy the appeal evidence gate without a substantiating field event.

**Fix:** factor the field-event check into `engine/events` as `recordedCropLossEvent(state, crop, year)` and require it in both `claimDocumentsFiledForCrop` and `unbackedCropProofs`.

## Design — filed acreage is caller-written; prompt cites the wrong readiness symbol (OPEN)

**Evidence (source-verified):** `tools/registry/programs.ts` writes caller `answers.filedAcres` to `acreageReportKey`; `cropClaimReadiness` (`engine/insurance-engine.ts:730-757`) gates notice/adjuster/doc state only, not acreage/events. Prompt §3.3 attributes the acreage/event gate to `cropClaimReadiness`; the real gate is `claimDocumentsFiledForCrop` plus FSA settlement's `acreageSpotCheck`.

**Fix:** add a state-derived `filedAcres` cross-check to `cropClaimReadiness` (or rename the documented gate), and update the prompt's §4 symbol list.

## Verified guards (not findings)

- 5% tolerance and state-derived planted evidence (`programs.ts#acreageSpotCheck`, `#fsaPlantedAcresForCrop`).
- FSA settlement withholds on spot-check and document gates (`programs.ts:1260-1300`).
- Appeal ignores all caller amount/date/evidence overrides (`tools/registry/insurance.ts`).
- Disaster aid requires its own acreage/insurance prerequisites (`tools/registry/disaster-aid.ts`).

## Now-fixed items

None. All three findings remain open against the current tree.
