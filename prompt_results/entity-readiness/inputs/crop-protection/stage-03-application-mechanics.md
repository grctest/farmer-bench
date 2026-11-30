# Stage 3 — Application mechanics (`crop protection SKUs`)

A spray is not a notice: `spray_field` books a gated work order and `applySprayWorkOrder` settles it into persisted pest/resistance/inventory state; `resistanceFactorAfterSpray` is consumed by live agronomy/scouting paths.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Booking | `createSprayWorkOrder` (registry/field-work.ts:270) | source-verified | present |
| Settlement | `applySprayWorkOrder` (crop-operations.ts:970) ← crop-completion.ts:1449 | source-verified | present |
| Resistance | `resistanceFactorAfterSpray` (application-constraints.ts:1527) → agronomy.ts:392, pests.ts:841 | source-verified | present |
| Label/PHI/REI/buffer | hard gates derived from field state (registry/field-work.ts:218) | source-verified | present |
| Inventory debit | applied at settlement | source-verified | present |

## Complete trace

- **Public tool/action:** `spray_field` (aliases `product_id`, `rate_l_ac`, optional setup/ticket args), phase `M/A/E`.
- **Registration/availability:** single entry; machine/operator auto-binding or `QUEUED` with activation path; certifications `sprayer_applicator` + `wps_handler` and `spray_hand` specialty required.
- **Handler:** threshold block, label max-rate block, duplicate block, then `createSprayWorkOrder`; `withRecordedSprayMode` records mode of action.
- **Engine mutation:** on completion, chemical inventory is debited, pest pressure and resistance are updated, residue recorded on sprayer.
- **Scheduler/Night caller:** `applySprayWorkOrder` at work-order completion; resistance consumed in agronomy/pests/spatial-health.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** scouting reports resistance by mode; residues survive settlement.
- **Ledger/NAV:** dispatch/charges via `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757).

## Related findings

F-01 (prompt names a nonexistent handler) — the live loop itself has no core-loop defect.

## Resolved / now-fixed

Per-mode spray resistance is single-sourced in `resistanceFactorAfterSpray` and consumed by both the threshold block and scouting advice; confirmed no parallel authority.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `LABEL_RATE_EXCEEDED`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
