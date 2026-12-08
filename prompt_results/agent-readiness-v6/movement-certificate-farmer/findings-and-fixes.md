# Findings and fixes - movement-certificate farmer

Ranked by severity. No source, test, catalog, config or lat.md file was modified.

---

## MV-02 - Medium - no verification action samples movement records

- **Severity:** Medium (partial mechanic / hidden trust).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/chain-audit.ts#chainAuditReport` (`:41-91`), `#dutyEvidenceFor` (`:101-114`), `#recordChainAudit` (`:117-146`); `src/farmbench/engine/verification.ts#verificationFieldsFor` (`:846-913`); `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` `get_chain_audit` (`:1107`).
- **Why:** `get_chain_audit` returns `chainAuditReport(state)`, which reads only `state.chainAudit.records` and lifecycle duty definitions. Neither it nor `verificationFieldsFor` reads `herd.movements`. `dutyEvidenceFor` recognises only completed **work orders**, so a `movement` action that calls `recordChainAudit(..., status:'complete')` can be stored as `missing` unless a matching work order exists. The audit therefore cannot corroborate a movement certificate against the movement ledger.
- **Exact fix:** in `chainAuditReport` (or a dedicated verification action), cross-check each `records` duty row against `herd.movements` certificate ids and kinds; extend `dutyEvidenceFor` to accept a persisted movement row with a matching certificate for the records duty. Report a `missing_record:<movementId>` reason when a claimed movement has no ledger row.
- **Positive regression:** a herd with a recorded movement and matching certificate shows the records duty `complete` in `get_chain_audit`.
- **Negative regression:** a chain-audit "records complete" claim with no corresponding `herd.movements` row is downgraded to `missing` and does not raise `auditReady`.
- **Re-verified:** `chain-audit.ts:41-91,101-114,139-146`; `verification.ts:846-913`; `foundation.ts:1107` (source-verified). Fix assessment: valid as written - `recordChainAudit` already derives status from `dutyEvidenceFor` (`chain-audit.ts:138-146`), so extending it for the records duty is the narrowest change and does not affect other duties.

---

## MV-04 - Low - movement symbols cited under the wrong file

- **Severity:** Low (documentation drift).
- **Evidence class:** source-verified.
- **File/symbol:** the prompt's section 4 cites `appendHerdMovement`, `HERD_MOVEMENT_CAP`, `movementPage`, `issueMovementCertificate`, `certificateForHerd` under `src/farmbench/engine/livestock-sale-gate.ts`; they live in `src/farmbench/engine/livestock-movements.ts` (`:54,124,253,392,423`).
- **Why:** a cited file/symbol is missing at the named location. The current owner is `livestock-movements.ts`.
- **Exact fix:** update the reference to `livestock-movements.ts` (maintainer; lat.md/prompt not editable here).
- **Positive regression:** the reference resolves.
- **Negative regression:** n/a - documentation only.
- **Re-verified:** `livestock-movements.ts:54,124,253,392,423`; the prompt still cites `livestock-sale-gate.ts` for all five (source-verified). Fix assessment: valid; documentation-only.

## Resolved carryovers (do not re-report as open)

- MV-01: `MOVEMENT_RECORD_CAP` in `livestock-cohorts.ts:74` now re-exports `HERD_MOVEMENT_CAP` - one authority. Re-verified at `livestock-cohorts.ts:52,74` and `livestock-movements.ts:54`.
- MV-03: the implementation note records the single `IGNORED_MOVEMENT_CLEAR_FLAGS`/`ignoredMovementArgs` path and the follow-up `certificateId` handling as resolved/refuted; re-checked only at the note's claim, not re-litigated. Re-verified: `IGNORED_MOVEMENT_CLEAR_FLAGS` at `livestock-movements.ts:83-91` is the single list and `ignoredMovementArgs` at `:94-103` is its only reader.

---

## New findings (enhancement pass)

## NEW-01 (High) - movement retention can exceed the 256-row invariant and strand a herd

- **Severity:** High (deterministic core-loop dead end at the advertised cap; escalates to Critical once reached because the herd can no longer be moved, sold or processed and no recovery tool exists).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` (`:161-177`); `src/farmbench/engine/state/invariants-livestock.ts#assertHerdDepth` (`:124-127`); `src/farmbench/runner/dispatcher.ts:1518-1530`.
- **Why:** `appendHerdMovement` trims to `HERD_MOVEMENT_CAP` (256), then re-prepends the earliest purchase row when the trim dropped it and slices to `HERD_MOVEMENT_CAP + 1` (257). `assertHerdDepth` rejects any herd whose `movements.length > 256`, and the dispatcher runs `assertStateInvariants` after every state-changing tool. Once a herd holds 256 movements plus a purchase row, the next movement - from `manage_livestock action=movement`, a sale, a death, a birth or predation, all of which call `appendHerdMovement` - yields 257 rows and is rejected with `VALIDATION_ERROR`/`INVARIANT_VIOLATION`. Every retry reproduces it and the retained purchase row is never the row dropped, so the herd can never fall back under the boundary. The documented intent (earliest purchase row retained so the six-day arrival standstill stays provable) is right; the off-by-one against the invariant is the defect.
- **Exact fix:** keep the retained row inside the cap, e.g. `movements = [earliestPurchase, ...movements.filter((row) => row.id !== earliestPurchase.id)].slice(0, HERD_MOVEMENT_CAP)`, and make `assertHerdDepth` compare against `HERD_MOVEMENT_CAP` instead of the literal `256` so the two cannot drift.
- **Positive regression:** a herd at exactly 256 movements with an earliest purchase row appends one more movement, passes `assertStateInvariants`, and still contains the earliest purchase row and the newest row.
- **Negative regression:** after 300 appends the array stays at `HERD_MOVEMENT_CAP`, the earliest purchase row survives, and no tool call is rejected by the movements invariant.

## NEW-02 (Medium) - unreported-movement fine is capped at cash and the remainder is forgiven

- **Severity:** Medium (economically exploitable but bounded: the fine is 25,000 cents).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` (`:326-383`; fine computed `:344-347`, marker written `:368-378`); `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` (`:88`).
- **Why:** The fine posted for a T7 unreported movement is `Math.min(25_000, Math.max(0, cashCents))`. Once any amount is posted, `extendedSystems.livestockEvasionFines[movementId]` is set (`:368-378`) and the fine is never retried, so the unpaid remainder disappears permanently. An agent holding little cash pays almost nothing for evading a high-path-AI standstill. The same cash-capping pattern is flagged farm-wide in the synthesis; other sites accrue the unpaid remainder to `accounts_payable`.
- **Exact fix:** post the unpaid remainder to a payable (the pattern in `engine/lease-engine.ts:1529-1560` and `engine/finance.ts:150-151`) or only write the settled marker once the full fine is posted; keep the marker keyed to the movement id.
- **Positive regression:** cash 100 cents and a 25,000-cent fine -> cash 0, `fines` debited 25,000 (100 cash + 24,900 payable), marker set, and a second sale posts nothing.
- **Negative regression:** cash 50,000 cents -> cash 25,000, no payable, marker set.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| MV-02 | Confirmed (Medium) - `chain-audit.ts:41-91,101-114,139-146`; `verification.ts:846-913` |
| MV-04 | Confirmed (Low) - `livestock-movements.ts:54,124,253,392,423` |
| MV-01, MV-03 | Resolved carryovers re-confirmed |
| NEW-01 | New (High) - retention exceeds the 256 invariant |
| NEW-02 | New (Medium) - cash-capped evasion fine |

Counts: confirmed 2 / corrected 0 / invalidated 0 / new 2. No corrected or invalidated finding; no fix collides with another report's fix (the retention fix is local to `appendHerdMovement`, the fine fix follows the shared `payOrAccrue` pattern proposed in the synthesis).
