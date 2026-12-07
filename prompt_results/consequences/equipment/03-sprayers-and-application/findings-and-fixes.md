# Findings and fixes

## Resolved since prior audit

No prior audit used as proof; no gap re-asserted from old text.

## FB-EQ03-01 — Hygiene is opt-in; an unregistered sprayer records no residue

- **Severity:** Medium (hidden bypass of changeover/refusal gates)
- **Evidence:** source-verified
- **Location:** `[[src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue]]`
  (`sprayer-hygiene.ts:229-250`) returns `state` unchanged when the machine is not
  registered; `registerSprayer` (`sprayer-hygiene.ts:192-226`) is a separate action.
- **Why it matters:** `changeoverReason` and `sprayChangeoverRefusal` read only the
  persisted residue record, so a sprayer that was never registered can spray
  multiple product modes with no changeover refusal and no contamination debit.
- **Exact fix:** in `applySprayWorkOrder`, require the sprayer to be registered
  (or auto-register it on first spray) and record residue for every spray; refuse
  with a coded error if registration is missing.
- **Positive regression:** spray A then B on a registered unit → `UNCLEANED_CHANGEOVER`.
- **Negative regression:** spray A then B on an unregistered unit must NOT silently
  pass; assert a refusal or auto-registered residue.

## FB-EQ03-02 — Resistance-accrual helpers named by the prompt were not found

- **Severity:** Low (doc/design drift; needs confirmation)
- **Evidence:** source-verified search (rg), no match
- **Location:** `resistanceStampAfterPass`, `crossFieldResistanceUplift`,
  `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS` were not found in `src/farmbench` in
  this pass. `resistanceFactorAfterSpray` is imported by
  `spatial-nutrients-spray-health.ts:25` and used at `:861`.
- **Why it matters:** if the accrual helpers were removed, same-mode resistance
  pressure across passes is not implemented as the prompt/design claims.
- **Exact fix:** confirm current owner; either restore the accrual stamp or update
  the docs and the prompt anchors.
- **Positive regression:** repeated same-mode sprays raise resistance factor.
- **Negative regression:** a mode change resets the same-mode trip without caller override.

## FB-EQ03-03 — Label/resistance anchors moved out of `application-constraints.ts`

- **Severity:** Low (stale reference / moved symbol)
- **Evidence:** source-verified
- **Location:** `checkApplicationLabel`, `CROP_PROTECTION_LABELS`,
  `reiUntilTickFromHours`, `resistanceFactorAfterSpray` are imported/used in
  `src/farmbench/engine/spatial-nutrients-spray-health.ts:17-25`.
- **Exact fix:** update prompt/design links to the current owner.
- **Positive regression:** docs resolve to the real symbol.
- **Negative regression:** `lat check`-style link validation would fail on the old path.

## Unverified

- Duplicate rinsate/fine posting idempotency.
- Neighbour/water drift economic settlement end to end.
- Runtime at seeds 1/2/3 (not re-probed).
