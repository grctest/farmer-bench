# Overflow charge — pit-overflow and carcass farmer

## Verdict

**Unguarded against the stated contract.** The charge fires, but re-fires on every subsequent over-capacity night instead of exactly once per trigger.

## Design intent (lat.md)

`lat.md/environmental-systems.md#Manure storage and valorization` (`:45-49`) says `advanceManureStorageNight` charges overflow; `lat.md/invariants.md#Sensing, water, waste, manure` requires bounded storage structure but documents no once-only marker. Prompt §3.2 requires "exactly once per trigger, not indefinitely".

## Current-source verification

- **source-verified** `manure-storage.ts:464-495` — per facility, `after = max(0, before + generation − drawdown)`; if `after > capacityKg`, `pay(..., MANURE_STORAGE_KINDS[kind].overflowFineCents, ..., 'fines')` posts (`:468-475`) and a uniquely-keyed `MANURE_OVERFLOW` notice is appended (`:476-492`); the level is then clamped to capacity (`:494`).
- **source-verified** no `overflowCharged`, `lastOverflowDay` or application-key marker exists in the facility shape (`:337`) or `assertManureStorageState` (`:1129-1188`).
- **source-verified** `manureAlerts` (`manure-storage.ts#manureAlerts`) flags fill ≥0.8 / ≤7 days-to-full and reaches `buildObservation` via `observe-views.ts:2938` — the agent is warned **before** the crossing.
- **source-verified** with no haul, `drawdown ≈ 0`; after the first clamp the level is exactly `capacityKg`, so the next positive-generation night immediately exceeds it again → another fine and notice.

## Observed state changes / rejection codes / score effects

- **source-verified:** first crossing → one `fines` debit + `cash` credit, one `MANURE_OVERFLOW` notice, level clamped. Each later over-capacity night → one additional fine and one additional uniquely-keyed notice.
- **Rejection codes:** none on the automatic Night path; registration rejects bad input (`VALIDATION_ERROR`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`).
- **Score effect:** cash (and NAV via cash) falls by the fine every over-capacity night; no scoring exception.

## Gap

The once-per-trigger property is not implemented. It would need a persisted, facility-scoped marker analogous to the `crp_paid:<year>` / `lease_paid` application keys used in finance night. The repeated charge is visible (not silent), but it is indefinite.

## Fix direction (prose only)

1. Add `overflowMarks` (or `lastOverflowYearIndex/lastOverflowDay`) to the storage seam; post only when the current crossing is unmarked.
2. Clear the mark only after a real haul/drawdown below a documented freeboard threshold.
3. Keep the per-night notice for ongoing visibility; add a multi-night regression asserting exactly one `fines` posting.

**Evidence: source-verified.**
