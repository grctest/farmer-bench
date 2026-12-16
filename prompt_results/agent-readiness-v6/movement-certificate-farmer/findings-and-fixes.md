# Findings and fixes

## MV-1 — Critical — Movement retention can persist 257 rows against a 256 invariant
- **Owner:** `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` (line 128), invariant `src/farmbench/engine/state/invariants-livestock.ts` (lines 153-155).
- **Evidence (source-verified):** `movements = rows.slice(-HERD_MOVEMENT_CAP)` gives 256; if the earliest purchase row was rolled off it is prepended and the array is sliced to `-(HERD_MOVEMENT_CAP + 1)` = `-257`, keeping 257 rows. `assertLivestock` throws for `movements.length > 256`.
- **Impact:** a herd with a purchase record and >256 movements crashes the next validated Night close (harness error) - the core loop cannot survive a long season for that herd.
- **Fix:** keep the pinned purchase row inside the cap: after prepending, slice to `HERD_MOVEMENT_CAP` (e.g. `[earliestPurchase, ...movements.filter(r => r.id !== earliestPurchase.id).slice(-(HERD_MOVEMENT_CAP - 1))]`).
- **Positive regression:** append 300 movements to a purchased herd → length is exactly 256, the earliest purchase row survives, and the Night invariant passes.
- **Negative regression:** a herd with no purchase row keeps the newest 256 unchanged.

## MV-2 — Medium — No public verification samples movement records
- **Owner:** `src/farmbench/engine/verification.ts#evaluateVerificationCheck` / `#VERIFY_CHECK_OPERATIONS`; `src/farmbench/engine/chain-audit.ts#chainAuditReport`.
- **Evidence (source-verified):** the check kinds cover plant/spray/harvest operations and standalone audits; no check reads `herd.movements` or reconciles them with the chain-audit rows.
- **Impact:** the persona's evidence is stored but never spot-checked, so an unlogged or forged movement cannot be caught by verification.
- **Fix:** add a `movement_check` verification kind that reconciles the retained `herd.movements` window with `chainAuditReport` rows (count/ids/dates) and prices missing-record findings through the existing `missingRecordFindings` path.
- **Positive regression:** a documented move appears in both and passes.
- **Negative regression:** a movement without a chain-audit row yields `missing_record:` and the bounded re-filing cost.

## MV-4 — Low — Duplicated movement cap literal
- **Owner:** `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP` (line 71) vs `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` (57).
- **Evidence (source-verified):** both are 256; the cohort constant has no callers (documented legacy) and is kept local to avoid an engine import cycle, so the two can drift silently.
- **Fix:** move the constant into a dependency-free module both import (as was done for apiary/mite constants), or add an invariant/test asserting equality.
- **Positive regression:** changing one constant fails a parity check.
- **Negative regression:** no behaviour change.

## Resolved / not reproduced (re-verified)
- MV-03: `IGNORED_MOVEMENT_CLEAR_FLAGS`/`ignoredMovementArgs` exist and `certificateId` is echoed.
- The earliest-row rollover concern is refuted (the earliest purchase row is pinned) - though the pinning slice is the MV-1 defect.
