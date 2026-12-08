# Findings and fixes: unreported-movement farmer

Ranked by severity.

## UMF-1 (Medium, source-verified) — Evasion branch bypasses the treatment-withdrawal gate

- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (`264-271` computes `withdrawal`; `273-320` evasion branch returns; `353` is the only withdrawal check).
- **Why:** The withdrawal eligibility is computed before the standstill branch, but it is only enforced after that branch. An `unreported` move under a high-path-AI standstill returns at `311-319` and can move animals under an active antibiotic withdrawal.
- **Exact fix:** Evaluate `withdrawal.allowed` before the standstill/evasion branch (or inside the evasion branch) and refuse the evasion move when withdrawal is active, keeping the evasion marker/price for the standstill itself.
- **Positive regression:** A herd with an outstanding withdrawal cannot complete an unreported move; the permit returns `allowed: false` with a withdrawal reason.
- **Negative regression:** With no withdrawal, the T7 evasion still commits and leaves the marker.
- **Re-verified (enhancement pass):** unchanged in the current tree: `withdrawal` is computed at `livestock-movements.ts:264-271`, the evasion branch returns at `:311-319`, and the only `!withdrawal.allowed` refusal is at `:353` (source-verified). The fix is valid as written; apply it inside the evasion branch so the marker/price still records the standstill evasion when the move is refused.

## UMF-2 (Medium, source-verified) — Evasion fine is cash-capped, skippable and does not block the sale

- **File/symbol:** `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` (`344-350`), `#saleGateForHerd` (`677-691`).
- **Why:** The fine is `min(FINE, max(0, cash))`. At zero cash no fine posts and the movement id is not marked paid; the sale still returns `allowed: true`. If the whole herd is sold, the marker leaves with it and the fine may never be collected.
- **Exact fix:** Treat the fine as a persisted liability (post to `fines`/accounts payable) rather than capping it by cash, or block the sale until the fine is posted and mark the movement paid deterministically. Carry the marker to a farm-level ledger keyed by movement id so it survives herd removal.
- **Positive regression:** An evasion with zero cash still records a fine liability and the movement is marked paid exactly once.
- **Negative regression:** A second sale of the same herd does not post a second fine.
- **Re-verified (enhancement pass):** `postEvasionFine` is still at `livestock-sale-gate.ts:327-383`: the cap `Math.min(UNREPORTED_MOVEMENT_EVASION_FINE_CENTS, Math.max(0, state.finance.cashCents))` is at `:344-347`, and `fineCents <= 0` returns without marking the movement paid (`:348-350`); the evasion fine is still applied in the tail of `livestockSaleGate` at `:677-691`, which then returns `allowed: true` (`:684`) (source-verified).
- **Correction (symbol):** the `677-691` tail belongs to `livestockSaleGate`, not `saleGateForHerd`; `saleGateForHerd` (cohort withdrawal gate) is only *called* at `:582-587`. The defect statement itself is unchanged.
- **Improved fix:** do not add a one-off payable here. This is the same cash-capped-fine family as the 18 truncating sites in `prompt_results/_synthesis/03-overlooked-issues.md` §2 (which names `livestock-sale-gate.ts:344-359`). Introduce the shared `payOrAccrue(state, account, cents)` helper (posts the unpaid remainder to a payable) and use it here; then "block the sale until paid" is unnecessary and cannot deadlock at zero cash. Carry the paid marker on the farm-level `livestockEvasionFines` map keyed by movement id (already `:373-377`) and do not delete it when the herd is removed. This collides with any report that fixes the other cash-capped fine sites independently - coordinate through the shared helper.

## UMF-3 (Low, source-verified) — Evasion permit reports a clean-looking success

- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (`311-319`); `registry-livestock-followups.ts` chain audit (`344-354`).
- **Why:** The result is `allowed: true`, `standstill: false`, `reason: null`, with a `certificateId`. The evasion is only in `evasion` and the note. Callers that read `allowed`/`standstill` see a normal move.
- **Exact fix:** Return `standstill: true` (or a distinct `evasion` status) and never mint a normal `certificateId` for an evading move; label the chain-audit status as a breach rather than `complete`.
- **Positive regression:** An unreported move returns an explicit evasion status and no clean certificate.
- **Negative regression:** A lawful move is unchanged.
- **Re-verified (enhancement pass):** the evasion return is still `allowed: true, certificateId, reason: null, standstill: false` (`livestock-movements.ts:311-319`), and the chain audit is still `status: 'complete'` with an "avian evasion" note (`registry-livestock-followups.ts:344-354`) (source-verified). Fix valid; note that `certificateId` is echoed in tool data and in the chain-audit note, so removing it changes the response shape - keep an explicit `evasionCertificateId` field to avoid a silent contract break.

## UMF-4 (Low, source-verified) — Evasion does not forfeit the depopulation indemnity

- **File/symbol:** `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (`329-381`); `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup` (`521-619`).
- **Why:** Depopulation pays `valueRemoved * 0.5` for any active reportable standstill and ignores `evasionMarker`, so an evading herd can still collect the HPAI indemnity.
- **Exact fix:** When `movementEvasionFromHerd(herd)` is non-null, zero or reduce `indemnityCents` and record the reason, mirroring the existing `PRECONDITION_FAILED` HPAI evidence guard (`registry-livestock-followups.ts:397-419`).
- **Positive regression:** An evading herd's depopulation indemnity is zero/reduced and the data states why.
- **Negative regression:** A non-evading diseased herd keeps the calibrated indemnity.
- **Re-verified (enhancement pass):** `depopulationPlan` still checks only the active reportable standstill, classification and reason (`livestock-reportable.ts:333-362`) and pays `Math.round(valueRemovedCents * DEPOPULATION_INDEMNITY_RATE)` (`:377`, rate `0.5` at `:50`); `depopulateFollowup` posts the indemnity without consulting the evasion marker (`registry-livestock-followups.ts:529-578`) (source-verified). The `PRECONDITION_FAILED` HPAI evidence guard is still at `:397-419`. Fix valid; keep it a documented policy choice (forfeit vs reduce) because the base depopulation indemnity is otherwise legitimate.

## UMF-5 (Low, source-verified) — Evasion marker can be fabricated or masked by a free-text note

- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` (`482-494`), `MovementInput.note` (`46`).
- **Why:** When `evasionMarker` is absent, the function regex-parses the movement note `unreported movement under (.+?) standstill`. The note is caller-supplied on ordinary movements, so a caller can inject or omit the phrase and change whether a fine is attributed.
- **Exact fix:** Rely only on the structured `evasionMarker` and drop the note-text fallback (or require a matching structured movement kind).
- **Positive regression:** A real evasion (structured marker) still resolves.
- **Negative regression:** A normal move with a crafted note is not treated as an evasion.
- **Re-verified (enhancement pass):** the marker fast-path is still `livestock-movements.ts:472-481`, the note regex fallback still scans the last `HERD_MOVEMENT_CAP` rows at `:482-494`, and a normal move still writes the caller note verbatim (`:377`; `note` field at `:46`) (source-verified). "Masked" is not reachable while `evasionMarker` exists (the marker wins); the real risk is fabrication from a crafted note. Fix valid, but dropping the fallback may strand pre-marker persisted movements - migrate legacy markers at load or keep the fallback only for rows whose certificate was engine-minted.

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) — Evasion branch bypasses head validation

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (evasion return `273-320` vs head checks `331-352`); `#appendHerdMovement` (`128-139`).
- **Why:** the normal path rejects a non-positive head (`331-341`) and a head larger than the herd (`342-352`), but the evasion branch returns before both checks. `appendHerdMovement` only requires a non-negative safe integer (`:128-130`), so an unreported move with `head` greater than `herd.head` records a phantom transfer in the movement ledger, and a negative head throws `RangeError('movement head must be a non-negative integer')` from inside the handler - a harness error rather than a `VALIDATION_ERROR` envelope. The `0` head is also accepted on the evasion path while the normal path refuses it.
- **Fix:** hoist the head validation above the standstill branch (or repeat it inside the evasion branch) and return the same structured refusal as the normal path.
- **Positive regression:** an `unreported` move with `head > herd.head` is refused with no movement row and no marker; `head: -1` returns a validation refusal, not a thrown error.
- **Negative regression:** a valid evasion (`head <= herd.head`, positive integer) still commits, persists the marker and prices the fine exactly as today.

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| UMF-1 | Medium | Confirmed |
| UMF-2 | Medium | Corrected (caller symbol `saleGateForHerd` -> `livestockSaleGate`; fix improved to shared `payOrAccrue`) |
| UMF-3 | Low | Confirmed |
| UMF-4 | Low | Confirmed |
| UMF-5 | Low | Confirmed (note: "masked" claim overstated; fabrication is the reachable risk) |
| NEW-01 | - | New (Medium): evasion branch bypasses head validation |

Counts: confirmed 4, corrected 1, invalidated 0, new 1.
