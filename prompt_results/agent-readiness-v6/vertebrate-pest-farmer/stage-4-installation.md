# Stage 4 - Installation (install_wildlife_control)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `install_wildlife_control {fieldId, controlId, enforcePayback?}` registered once. |
| Reachable | pass | Requires field, known control id and cash; duplicate active control is refused. |
| Executed | pass | `src/farmbench/engine/wildlife.ts#installWildlifeControl` prunes expired controls, refuses duplicates and the cap (`MAX_WILDLIFE_CONTROLS_PER_FIELD`), rejects below-threshold installs when payback is enforced, then posts `crop_protection`/`cash` and appends a dated `WC-` record.
| Effective | pass | Control persists with an install date and decays by `controlEfficacy`.
| Observable / recoverable | pass | `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `BELOW_ECONOMIC_THRESHOLD`, `INSUFFICIENT_FUNDS` are specific and non-destructive.
| Settled / durable | pass | Cash posts once; unique ids from the taken set.
| Repeatable / economical | pass | Re-install after expiry.

## Trace

- Engine: `installWildlifeControl`, `controlEfficacy`, `wildlifeTreatmentDecision`.
- Persisted state: `field.wildlife.controls`.
- Ledger/NAV: `crop_protection` debit.
- Exact symbols as above.

## Notes

No defect found.
