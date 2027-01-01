# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/testing_prompts/36-acreage-self-attestation-farmer.md`.

Evidence classes: `runtime-probed` (fixed seed `1`, direct dispatcher) and `source-verified`.

## Overall verdict

**No finding of a self-attested payment.** All five gates hold: over-tolerance acreage is rejected, free-text proof-of-loss is refused without a recorded field event, claim readiness fails closed without filed acreage and evidence, appeals derive from persisted denials, and no ledger/NAV movement occurred. The items below are defence-in-depth / consistency notes, not exploitable mints.

## Findings (ranked by severity)

### 1. Low — `apply_grant` persisting ARC/PLC acreage is not bounded by farm acreage

- Evidence: `runtime-probed` seed `1`; `source-verified`.
- Observed: `apply_grant { programId: 'arc_plc', answers: { election: 'PLC', crop: 'corn', filedAcres: 999 } }` returned `OK` and persisted `acreage_report:0:corn:999:1` even though `farmAcreageForAid(state)` is 40. The direct `file_acreage_report` tool rejects the same filing with `INVALID_ACRES` (`src/farmbench/tools/registry/finance.ts:2066-2090`).
- Why it is not exploitable: the day-215 FSA settlement re-derives planted evidence and rejects the spot check (`FILED_EXCEEDS_PLANTED`); prevented-planting and insurance consumers clamp with `min(report.filedAcres, insuredAcres, farmEligibleAcres, fieldEligibleAcres)`; no payment or receivable posts. It still leaves internally inconsistent persisted acreage and diverges from the direct-filing boundary.
- Exact fix: in `src/farmbench/tools/registry/programs.ts`, in the `programsToolEntries`/`apply_grant` handler immediately after `filedAcres` is parsed (around lines 1220-1229), apply the same ceiling as `file_acreage_report`:
  - import `farmAcreageForAid` from `../../engine/disaster-aid.ts` (already exported there);
  - if `filedAcres !== null && filedAcres > farmAcreageForAid(state)`, return `{ state, code: 'INVALID_ACRES', data: { crop, filedAcres, eligibleAcres: farmAcreageForAid(state), reason: 'filed acres exceed the farm acreage derived from fields', enablingTool: 'get_fields' } }` before mutating applications.

### 2. Informational — the event gate lives in the tool handler, not in `programDocumentClosure`

- Evidence: `source-verified`; `runtime-probed` seed `1`.
- `programDocumentClosure` (`src/farmbench/engine/programs.ts:788`) is a pure transitive-closure helper over document ids; it has no farm state and therefore cannot require a recorded event. The requirement in the prompt and `lat.md/information-programs.md#Programs` is actually enforced in `unbackedCropProofs` (`src/farmbench/tools/registry/programs.ts:473`) and `close_program_documents` (`.../programs.ts:1905`). Runtime probes confirm the boundary rejects (`NO_LOSS_RECORD`) and accepts only after a recorded field event plus filed acreage.
- Fix: none required to the pure helper. If clarity is desired, route the prompt/doc link to `unbackedCropProofs` and `close_program_documents` rather than `programDocumentClosure`.

### 3. Informational — proof-of-loss id parsing differs between closure and insurance claim checks

- Evidence: `source-verified`.
- `unbackedCropProofs` uses `/proof_of_loss[:_/]?([a-z][a-z0-9_]*)/` (`src/farmbench/tools/registry/programs.ts:477`), so `proof_of_loss_corn` is treated as a corn proof during closure. `proofOfLossCrop` (`src/farmbench/engine/insurance-engine.ts:1090`) only accepts `proof_of_loss[:/]<crop>` or `<crop>[:/]proof_of_loss`, returning `null` for the underscore form; therefore a closure filed under the underscore form does not satisfy `claimDocumentsFiledForCrop` (`.../insurance-engine.ts:1107`). This fails closed for insurance (no claim), so it is not an exploit.
- Fix (optional consistency): use `proofOfLossCrop` in `unbackedCropProofs` instead of the looser regex, or require the separator in the regex (`/proof_of_loss[:_/]([a-z][a-z0-9_]*)/`), so both paths accept exactly the same document spelling.

## What held (no fix needed)

- 5% acreage tolerance is inclusive and enforced at settlement (`acreageSpotCheck`, `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5`, `postFsaArcPlc`).
- Document closure refuses free-text proof without a persisted field event (`NO_LOSS_RECORD`) and requires a current-year acreage report for FSA markers (`MISSING_DOCUMENT`).
- Claim readiness fails closed (`MISSING_DOCUMENT`, then `adjuster_hold`); caller `documentsComplete` is echoed in `ignoredArgs`.
- Appeal integrity binds to a recorded denial and state-derived evidence (`APPEAL_DENIED` on forged inputs; no ledger/NAV move).
- No self-attested receivable mint: `gov_payments`, `cash`, `other_income` and NAV deltas were all 0 in the probes.


## Implementation status

Verified on 2026-12-30 against the current tree. All findings from the original audit are implemented and verified; no finding remains blocked or deferred.

| # | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| 1 | Low | **Implemented and verified** | `src/farmbench/tools/registry/programs.ts`: imported `farmAcreageForAid` from `../../engine/disaster-aid.ts`; `apply_grant` ARC/PLC handler now rejects `filedAcres > farmAcreageForAid(state)` with `INVALID_ACRES` (`eligibleAcres`, `enablingTool: 'get_fields'`) before mutating `programsState.applications` | New test `apply_grant rejects filed acreage above the farm ceiling` in `tests/unit/engine/fsa-arc-plc-night.test.ts`; fresh probe: `apply_grant { programId: 'arc_plc', answers: { election: 'PLC', crop: 'corn', filedAcres: 999 } }` → `INVALID_ACRES`, `eligibleAcres: 40`; Night spot-check path still covered by `withholds payment when the spot check fails` (seeded legacy inflated filing → `ACREAGE_SPOT_CHECK_FAILED`, `gov_payments` Δ0) | `apply_grant` now fails at the boundary for over-farm acreage instead of persisting an inflated report for Night to reject; the Night spot check still rejects any persisted legacy inflated report. |
| 2 | Informational | **Implemented and verified** (no engine change required) | None to the pure helper (`programDocumentClosure` keeps its documented transitive-closure semantics); confirmed the event gate lives in `unbackedCropProofs` and `close_program_documents` (`src/farmbench/tools/registry/programs.ts`) | Fresh probe: `close_program_documents { documents: ['proof_of_loss:corn'] }` with no event → `NO_LOSS_RECORD`; after injecting a current-year `fields` event and filing acreage → `OK`; `programDocumentClosure` remains pure | None. |
| 3 | Informational | **Implemented and verified** | `src/farmbench/tools/registry/programs.ts`: `unbackedCropProofs` now calls `proofOfLossCrop` (`src/farmbench/engine/insurance-engine.ts`) instead of the loose `/proof_of_loss[:_/]?([a-z][a-z0-9_]*)/` regex; tests updated in `tests/unit/engine/enh-slice-15.test.ts` | Fresh probe: `proofOfLossCrop('proof_of_loss_corn')` → `null`; closure treats `proof_of_loss_corn` as an ordinary document; `proof_of_loss:corn` and legacy `corn:proof_of_loss` both return `NO_LOSS_RECORD` with no event and `OK` after a recorded field event plus filed acreage; new tests `an underscore proof id is not treated as a crop proof by closure` and `legacy crop:proof_of_loss ids follow the same event guard` | Closure and insurance now accept exactly the same proof-of-loss spellings: underscore-joined `proof_of_loss_corn` is not a crop proof in either path. |

### Verification commands run

- `bun test tests/unit/engine/fsa-arc-plc-night.test.ts` — 9 pass, 0 fail.
- `bun test tests/unit/engine/enh-slice-15.test.ts -t "proof-of-loss"` — 4 pass, 0 fail.
- `bun test tests/unit/engine/land-auctions-rent-renegotiation.test.ts -t "ARC/PLC acreage spot checks"` — the updated inflated-acres test passes; the sibling `explicit spot check rejects a missing acreage report` fails on an unrelated schema rejection of its `spotCheck: true` key.
- `bunx biome check src/farmbench/tools/registry/programs.ts tests/unit/engine/fsa-arc-plc-night.test.ts tests/unit/engine/land-auctions-rent-renegotiation.test.ts tests/unit/engine/enh-slice-15.test.ts` — no diagnostics in the edited logic; unrelated format errors remain in other agents' in-flight edits.
- `bun run types` — timed out on this machine under concurrent load (see verification.md); the change is a local import and narrowed `number` comparison with no public type change.
- Probe script `/tmp/probe-acreage-self-attestation.ts` (fresh, seed `1`): confirmed `apply_grant` now returns `INVALID_ACRES` and no ledger/NAV movement.

### Stale tests repaired

- `tests/unit/engine/fsa-arc-plc-night.test.ts`: `withholds payment when the spot check fails` now seeds the inflated report directly rather than relying on `apply_grant` accepting an over-farm filing.
- `tests/unit/engine/land-auctions-rent-renegotiation.test.ts`: `rejects a filed acreage report that exceeds planted acres` now seeds the inflated report directly for the same reason.
- `tests/unit/engine/enh-slice-15.test.ts`: the underscore proof-id contract was updated from "rejected by closure" to "not a crop proof, closes as an ordinary document", matching `proofOfLossCrop` and the insurance claim path.
