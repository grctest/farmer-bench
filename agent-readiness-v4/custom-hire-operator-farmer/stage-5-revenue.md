# Stage 5 — Revenue (v4)

## Intended behavior

`prompts/26-custom-hire-operator-farmer.md` §3.5 asks for `record_ancillary_income` with `customWorkMarginCents`, phase caps, `ownerHourConflict`, dominance guard and `customWorkLateLiabilityCents`.

## Current state

**Works (source-verified, runtime not re-probed).** `record_ancillary_income` validates posted offers, enforces a cumulative per-phase cap, posts a balanced ledger entry and always returns `OK`, reporting truncation in `data.cappedCents` (F1/F3). `ancillaryDominanceGuard` blocks further income once the cap is exhausted and emits a notice (F3b). `customWorkLateLiabilityCents` posts a real `losses` charge (F4), `customWorkMarginCents` is wired (N3), and a `clientId` must be a real neighbour (F14). Negative-margin jobs post the real loss and return `OK` (F15).

**Broken/missing.** NEW-1 (High): the `ownerHourConflict` guard is still skipped when `ownerHours` is omitted with `offFarmHours = 0` and an available owner (`src/farmbench/tools/registry/finance.ts:1838-1844`). F2/NEW-5: with no posted offers, caller-supplied `rateCents`/`units` still settle (`:1820-1825`). Source-verified, runtime not re-probed.

## Fix

Call `ownerHourConflict` unconditionally and remove the caller rate/units fallback. Exact fixes in `findings-and-fixes.md`.

## Verdict

Revenue settles honestly within caps; two caller-trust seams (hours and rates) remain open.
