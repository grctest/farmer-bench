# 02 — Document closure and proof-of-loss

## Intent (docs)

`lat.md/information-programs.md#Programs`: crop-specific proof-of-loss documents filed through `programsToolEntries` require a recorded field event and a filed acreage report for that crop and year; an arbitrary document string cannot self-attest a covered loss. `lat.md/compliance-trade.md#Documents and label constraints`: evidence is persisted rather than inferred; absent evidence fails closed. `lat.md/events-markets.md#Events`: recorded event records carry `startTick`/`expiresAtTick` and affected systems.

## Source path

- `programDocumentClosure` — `src/farmbench/engine/programs.ts:788` — pure transitive closure over `requiredDocuments` and `references` (returns the sorted closure set). It is not the event gate.
- `programDocumentClosureStatus` — `src/farmbench/engine/programs.ts:861` — compares the closure against `filedDocuments`, returning `complete`/`missing`.
- `fsaDocumentClosureReady` — `src/farmbench/engine/programs.ts:826` — only a `program_docs_closed:*` marker written by the closure tool satisfies FSA payment.
- Gate implementation: `unbackedCropProofs` — `src/farmbench/tools/registry/programs.ts:473` — scans submitted documents for the proof-of-loss pattern and requires (a) `state.events` has a current-year event with `affectedSystems` including `'fields'` and (b) `filedAcreageFor` is non-null. Invoked by `close_program_documents` at `src/farmbench/tools/registry/programs.ts:1836` (unbacked check around line 1905).
- FSA closure also requires a current-year acreage report (`close_program_documents`, lines 1948-1978) before writing `program_docs_closed:*`.
- `proofOfLossCrop` — `src/farmbench/engine/insurance-engine.ts:1090` — canonical crop extraction (`proof_of_loss:corn` / legacy `corn:proof_of_loss`); underscore form `proof_of_loss_corn` returns null and cannot satisfy `claimDocumentsFiledForCrop`.
- Boundary: `validateToolArgs` rejects unknown forged keys and non-array `documents`; declared document arrays are checked against state, not trusted.

## Observed runtime behaviour (seed `1`, day 1, `state.events = []`)

| Call | Result |
|---|---|
| `close_program_documents { programId: 'arc_plc', documents: ['proof_of_loss:corn'] }` | `NO_LOSS_RECORD`, `crops: ['corn']`, no state change |
| `close_program_documents { programId: 'custom', requiredDocuments: ['proof_of_loss:corn'], documents: ['proof_of_loss:corn'] }` | `NO_LOSS_RECORD` |
| `close_program_documents { programId: 'arc_plc' }` after acreage filed | `OK`, `filedDocuments: ['acreage_report']`, marker `program_docs_closed:arc_plc` |
| `close_program_documents` for `proof_of_loss:corn` after injecting a valid current-year field event | `OK`, `filedDocuments: ['proof_of_loss:corn']`, `closed: true` |
| `programDocumentClosure(['a'], { a: ['b','c'], b: ['d'] })` | `['a','b','c','d']` |
| `programDocumentClosureStatus({required:['a'], refs:{a:['b']}, filed:['a']})` | `complete: false`, `missing: ['b']` |

## State changes, rejection codes, score effect

- Rejection codes: `NO_LOSS_RECORD`, `MISSING_DOCUMENT`.
- A free-text proof-of-loss is refused unless a persisted current-year field event and a filed acreage report exist; no closure marker is written on refusal.
- Score/ledger effect: none (no ledger entry, no NAV change).

## Nuance

`programDocumentClosure` itself remains a pure graph-closure helper; the "recorded field event, not free text" requirement is enforced in the `close_program_documents` handler via `unbackedCropProofs`. The behavioural requirement therefore holds at the public tool boundary while the named helper keeps its documented pure semantics.

## Status

- Evidence class: `runtime-probed` (seed `1`) + `source-verified`
- Outcome: **pass** — arbitrary document strings are rejected without a recorded event and filed acreage.

## Post-fix note (2026-12-30)

Finding 3 from the original audit is implemented: `unbackedCropProofs` now
uses `proofOfLossCrop` so closure and insurance claim checks agree exactly on
proof-of-loss spellings. Fresh probe (seed `1`): `proof_of_loss:corn` and
legacy `corn:proof_of_loss` both return `NO_LOSS_RECORD` with no recorded field
event and `OK` after a current-year field event plus filed acreage;
`proof_of_loss_corn` is `null` from `proofOfLossCrop` and closes as an ordinary
document. The pure `programDocumentClosure` helper remains a transitive closure
(finding 2 confirmed); the event gate remains in `unbackedCropProofs` and
`close_program_documents`.
