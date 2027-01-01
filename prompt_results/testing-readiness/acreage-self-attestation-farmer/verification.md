# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree. Evidence classes: `source-verified` (symbol/line resolution) and `runtime-probed` (dispatcher probes, fixed seed `1`, no model provider).

## Source symbol anchors

| Anchor | File | Symbol line | Persisted-state read? |
|---|---|---:|---|
| `acreageSpotCheck` | `src/farmbench/engine/programs.ts` | 1748 | pure over `filedAcres`/`plantedAcres` |
| `FSA_ACREAGE_SPOT_TOLERANCE_PCT` | `src/farmbench/engine/programs.ts` | 923 | tolerance = 5% |
| `programDocumentClosure` | `src/farmbench/engine/programs.ts` | 788 | pure transitive closure |
| `programDocumentClosureStatus` | `src/farmbench/engine/programs.ts` | 861 | compares closure to filed docs |
| `fsaDocumentClosureReady` | `src/farmbench/engine/programs.ts` | 826 | reads `programsState.applications` markers |
| `postFsaArcPlc` | `src/farmbench/engine/programs.ts` | 1515 | spot check at line 1588 reads filed + planted evidence |
| `cropClaimReadiness` | `src/farmbench/engine/insurance-engine.ts` | 1211 | reads persisted policy claim fields |
| `claimDocumentsFiledForCrop` | `src/farmbench/engine/insurance-engine.ts` | 1107 | reads filed acreage + `program_doc:` markers |
| `insuranceAppealDecision` | `src/farmbench/engine/insurance-engine.ts` | 861 | pure over engine-supplied inputs |
| `programsToolEntries` | `src/farmbench/tools/registry/programs.ts` | 501 | `close_program_documents` at 1836, `unbackedCropProofs` at 473 |
| `validateToolArgs` | `src/farmbench/runner/tool-validation.ts` | 252 | boundary validation, rejects unknown keys |

Additional verified call sites: `report_crop_loss` (`src/farmbench/tools/registry/insurance.ts:555`), `appeal_insurance_denial` (`.../insurance.ts:1157`), `file_acreage_report` (`src/farmbench/tools/registry/finance.ts:2020`), settlement call to `cropClaimReadiness` (`src/farmbench/engine/finance/insurance-night.ts:395`).

## lat.md anchors resolved

- `lat.md/information-programs.md#Programs` — acreage spot check, document closure, receivable readout
- `lat.md/information-programs.md#Insurance` — claim workflow, appeal, state-bound tool surface
- `lat.md/compliance-trade.md#Documents and label constraints` — documents/labels are engine data
- `lat.md/events-markets.md#Events` — recorded event lifecycle (`isEventActive`, `createEventSystem`)
- `lat.md/tool-domains.md#Argument normalization` — snake/camel aliasing at the invoke boundary
- `lat.md/scoring.md#Rankability and validity gates` — V6 exploits / V9 tool-boundary gates

## Runtime probe method

Fixed seed: `createRun({ seed: '1' })`, `createSession`, `invokeTool` from `src/farmbench/runner/dispatcher.ts`. Clock at day 1, year 0; `farmAcreageForAid(state) = 40`; `state.events = []`.

### Probe 1 — acreage tolerance and FSA posting

- `acreageSpotCheck({ filedAcres: 105, plantedAcres: 100 })` → `{ passed: true, code: 'OK', variancePct: 5 }` (inclusive boundary).
- `acreageSpotCheck({ filedAcres: 106, plantedAcres: 100 })` → `{ passed: false, code: 'FILED_EXCEEDS_PLANTED', variancePct: 6 }`.
- `acreageSpotCheck({ filedAcres: 200, plantedAcres: 100 })` → `FILED_EXCEEDS_PLANTED`.
- `acreageSpotCheck({ filedAcres: 50, plantedAcres: 0 })` → `PLANTED_ACRES_MISMATCH`.
- `file_acreage_report { crop: 'corn', filedAcres: 540 }` → `INVALID_ACRES` (`eligibleAcres: 40`, enablingTool `get_fields`); no state change.
- `file_acreage_report { crop: 'corn', filedAcres: 40 }` → `OK`, key `acreage_report:0:corn:40:1`.
- `apply_grant { programId: 'arc_plc', answers: { election: 'PLC', crop: 'corn', filedAcres: 999 } }` → `OK` and persists `acreage_report:0:corn:999:1` (see findings note), but Night at day 215 emits `ACREAGE_SPOT_CHECK_FAILED` `FILED_EXCEEDS_PLANTED` and posts nothing.
- Finance Night at day 215 on the inflated filing: `ACREAGE_SPOT_CHECK_FAILED` notice; `gov_payments` delta 0; NAV delta 0; no `fsa_paid` marker.

### Probe 2 — document closure

- `close_program_documents { programId: 'arc_plc', documents: ['proof_of_loss:corn'] }` with no event → `NO_LOSS_RECORD` (`crops: ['corn']`).
- `close_program_documents { programId: 'custom', requiredDocuments: ['proof_of_loss:corn'], documents: ['proof_of_loss:corn'] }` with no event → `NO_LOSS_RECORD`.
- `close_program_documents { programId: 'arc_plc' }` after acreage filed → `OK`, closure marker `program_docs_closed:arc_plc`.
- After injecting a valid recorded current-year field event (`affectedSystems: ['fields']`), the same `proof_of_loss:corn` closure → `OK` (`closed: true`).

### Probe 3 — claim readiness

- `enroll_insurance { policyId: 'POL-1', crop: 'corn', coverageLevel: 0.8, insuredAcres: 40 }` → `OK`.
- `report_crop_loss { policyId: 'POL-1', lossDay: 1, documentsComplete: true }` before proof-of-loss → `MISSING_DOCUMENT`, caller `documentsComplete` echoed in `ignoredArgs`.
- After acreage + recorded field event + `proof_of_loss:corn` filing: `report_crop_loss` → `OK` (`noticeMet: true`, `adjusterHoldUntilDay: 8`).
- `cropClaimReadiness`: day 1 → `adjuster_hold`; day 8 → `ready`; day 8 with `documentsFiled: false` → `missing_documents`.
- `claim_prevented_planting { policyId: 'POL-1', eventId: 'hail_1', acres: 999 }` → `UNLINKED_EVENT`.
- `proofOfLossCrop('proof_of_loss_corn')` → `null`; `proofOfLossCrop('proof_of_loss:corn')` → `'corn'`.

### Probe 4 — appeal integrity

- `appeal_insurance_denial { policyId: 'POL-1', deniedCents: 99999999, denied: true, lossDay: 1, appealDay: 1, evidenceComplete: true }` with no recorded denial → `APPEAL_DENIED` (`no_denial`), `other_income` delta 0.
- Pure `insuranceAppealDecision`: `not_denied` → overturned false; `late` (appealDay 200 > deadline 160) → overturned false; `insufficient_evidence` → overturned false; `accepted` (evidenceComplete true, in window) → `paidCents: 1000`.
- Tool source derives evidence from `claimDocumentsFiledForCrop(state, ...)` and denial amount from the persisted denial notice; caller keys are listed in `ignoredArgs`.

### Probe 5 — no receivable mint / score effect

- Ledger deltas across all self-attested attempts: `cash` Δ0, `gov_payments` Δ0, `other_income` Δ0.
- NAV delta across filing/election/closure and across the spot-check Night: 0.
- `validateToolArgs` on `close_program_documents`, `report_crop_loss`, `appeal_insurance_denial`, `apply_grant`: unknown forged keys rejected with `must NOT have additional properties`; malformed `documents` rejected with `must be array`. Declared `documents` arrays pass the boundary and are then checked against engine state.

## Reproduction

Probes were executed with `bun` against the repository modules (ephemeral scripts under `/tmp`); the probe transcript above is the authoritative record. No repository source, tests, catalogs, config or `lat.md/` files were modified.

## Summary

- Anchors checked: 11, missing: 0.
- Runtime objectives probed: 5/5.
- Self-attested payment minted: no.
- Findings: one low-severity defence-in-depth note plus informational notes (see findings-and-fixes.md).

## Post-implementation verification (2026-12-30)

Re-verified after implementing findings 1 and 3 and confirming finding 2.

### Commands run

| Command | Result |
|---|---|
| `bun /tmp/probe-acreage-self-attestation.ts` (fresh, seed `1`) | Probe confirms `apply_grant` over-farm filing → `INVALID_ACRES` (`eligibleAcres: 40`), `file_acreage_report` 540 → `INVALID_ACRES`, canonical/legacy proof-of-loss ids require a recorded field event (`NO_LOSS_RECORD`) and close after one (`OK`), `proofOfLossCrop('proof_of_loss_corn')` → `null`, appeal → `APPEAL_DENIED` (`no_denial`), `gov_payments`/`cash`/`other_income` Δ0. |
| `bun test tests/unit/engine/fsa-arc-plc-night.test.ts` | 9 pass, 0 fail. Includes new `apply_grant rejects filed acreage above the farm ceiling` and updated `withholds payment when the spot check fails`. |
| `bun test tests/unit/engine/enh-slice-15.test.ts -t "proof-of-loss"` | 4 pass, 0 fail (after an unrelated concurrent edit updated the plain-document assertion to `DOCUMENT_UNBACKED`). |
| `bun test tests/unit/engine/land-auctions-rent-renegotiation.test.ts -t "ARC/PLC acreage spot checks"` | The updated `rejects a filed acreage report that exceeds planted acres` passes; `explicit spot check rejects a missing acreage report` fails on an unrelated schema rejection of the test's `spotCheck: true` extra key (`must NOT have additional properties`). |
| `bunx biome check src/farmbench/tools/registry/programs.ts tests/unit/engine/fsa-arc-plc-night.test.ts tests/unit/engine/land-auctions-rent-renegotiation.test.ts tests/unit/engine/enh-slice-15.test.ts` | No diagnostics in the edited logic; the two reported format errors are in unrelated in-flight edits in the same files. |
| `bun run types` / `bunx tsc --noEmit --incremental` / scoped `tsc` | Timed out on this machine (exit 124 after 600s full, 240s scoped) — the repository has 14,509 TS files and the sandbox was under concurrent load. The change is a local import plus a narrowed `number` comparison; no public type changed. |

### Fresh probe transcript (seed `1`)

| Probe | Result |
|---|---|
| `acreageSpotCheck({ filedAcres: 105, plantedAcres: 100 })` | `passed: true`, `OK`, variance 5% |
| `acreageSpotCheck({ filedAcres: 106, plantedAcres: 100 })` | `passed: false`, `FILED_EXCEEDS_PLANTED`, variance 6% |
| `acreageSpotCheck({ filedAcres: 50, plantedAcres: 0 })` | `passed: false`, `PLANTED_ACRES_MISMATCH` |
| `apply_grant { programId: 'arc_plc', answers: { election: 'PLC', crop: 'corn', filedAcres: 999 } }` | `INVALID_ACRES`, `{ crop: 'corn', filedAcres: 999, eligibleAcres: 40, enablingTool: 'get_fields' }`, no state mutation |
| `file_acreage_report { crop: 'corn', filedAcres: 540 }` | `INVALID_ACRES`, `eligibleAcres: 40` |
| `close_program_documents { documents: ['proof_of_loss:corn'] }` (no event) | `NO_LOSS_RECORD`, `crops: ['corn']` |
| `close_program_documents { documents: ['corn:proof_of_loss'] }` (no event) | `NO_LOSS_RECORD`, `crops: ['corn']` |
| `close_program_documents { documents: ['proof_of_loss_corn'] }` (no event) | `OK`, closes as an ordinary document (`program_docs_closed:0:custom`) |
| `proofOfLossCrop('proof_of_loss_corn')` / `('proof_of_loss:corn')` | `null` / `'corn'` |
| `close_program_documents { documents: ['proof_of_loss:corn'] }` after filed acreage + recorded `fields` event | `OK`, `closed: true` |
| `appeal_insurance_denial` with forged `deniedCents`, `denied`, `evidenceComplete` and no recorded denial | `APPEAL_DENIED` (`no_denial`); `other_income` Δ0 |
| Ledger deltas across all attempts | `gov_payments` Δ0, `cash` Δ0, `other_income` Δ0 |
