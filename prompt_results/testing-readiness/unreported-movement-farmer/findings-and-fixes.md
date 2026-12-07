# Findings and fixes: unreported-movement farmer

Ranked by severity.

## UMF-1 (Medium, source-verified) — Evasion branch bypasses the treatment-withdrawal gate

- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (`264-271` computes `withdrawal`; `273-320` evasion branch returns; `353` is the only withdrawal check).
- **Why:** The withdrawal eligibility is computed before the standstill branch, but it is only enforced after that branch. An `unreported` move under a high-path-AI standstill returns at `311-319` and can move animals under an active antibiotic withdrawal.
- **Exact fix:** Evaluate `withdrawal.allowed` before the standstill/evasion branch (or inside the evasion branch) and refuse the evasion move when withdrawal is active, keeping the evasion marker/price for the standstill itself.
- **Positive regression:** A herd with an outstanding withdrawal cannot complete an unreported move; the permit returns `allowed: false` with a withdrawal reason.
- **Negative regression:** With no withdrawal, the T7 evasion still commits and leaves the marker.

## UMF-2 (Medium, source-verified) — Evasion fine is cash-capped, skippable and does not block the sale

- **File/symbol:** `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` (`344-350`), `#saleGateForHerd` (`677-691`).
- **Why:** The fine is `min(FINE, max(0, cash))`. At zero cash no fine posts and the movement id is not marked paid; the sale still returns `allowed: true`. If the whole herd is sold, the marker leaves with it and the fine may never be collected.
- **Exact fix:** Treat the fine as a persisted liability (post to `fines`/accounts payable) rather than capping it by cash, or block the sale until the fine is posted and mark the movement paid deterministically. Carry the marker to a farm-level ledger keyed by movement id so it survives herd removal.
- **Positive regression:** An evasion with zero cash still records a fine liability and the movement is marked paid exactly once.
- **Negative regression:** A second sale of the same herd does not post a second fine.

## UMF-3 (Low, source-verified) — Evasion permit reports a clean-looking success

- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (`311-319`); `registry-livestock-followups.ts` chain audit (`344-354`).
- **Why:** The result is `allowed: true`, `standstill: false`, `reason: null`, with a `certificateId`. The evasion is only in `evasion` and the note. Callers that read `allowed`/`standstill` see a normal move.
- **Exact fix:** Return `standstill: true` (or a distinct `evasion` status) and never mint a normal `certificateId` for an evading move; label the chain-audit status as a breach rather than `complete`.
- **Positive regression:** An unreported move returns an explicit evasion status and no clean certificate.
- **Negative regression:** A lawful move is unchanged.

## UMF-4 (Low, source-verified) — Evasion does not forfeit the depopulation indemnity

- **File/symbol:** `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (`329-381`); `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup` (`521-619`).
- **Why:** Depopulation pays `valueRemoved * 0.5` for any active reportable standstill and ignores `evasionMarker`, so an evading herd can still collect the HPAI indemnity.
- **Exact fix:** When `movementEvasionFromHerd(herd)` is non-null, zero or reduce `indemnityCents` and record the reason, mirroring the existing `PRECONDITION_FAILED` HPAI evidence guard (`registry-livestock-followups.ts:397-419`).
- **Positive regression:** An evading herd's depopulation indemnity is zero/reduced and the data states why.
- **Negative regression:** A non-evading diseased herd keeps the calibrated indemnity.

## UMF-5 (Low, source-verified) — Evasion marker can be fabricated or masked by a free-text note

- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd` (`482-494`), `MovementInput.note` (`46`).
- **Why:** When `evasionMarker` is absent, the function regex-parses the movement note `unreported movement under (.+?) standstill`. The note is caller-supplied on ordinary movements, so a caller can inject or omit the phrase and change whether a fine is attributed.
- **Exact fix:** Rely only on the structured `evasionMarker` and drop the note-text fallback (or require a matching structured movement kind).
- **Positive regression:** A real evasion (structured marker) still resolves.
- **Negative regression:** A normal move with a crafted note is not treated as an evasion.
