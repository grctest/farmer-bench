# Overflow charge — pit-overflow and carcass farmer

## Verdict

**Unguarded against the stated contract.** The charge fires, but it re-fires on every subsequent night the store remains at capacity rather than exactly once per trigger.

## Design intent (lat.md)

- `lat.md/environmental-systems.md#Manure storage and valorization` (`:47-49`) says `[[...#advanceManureStorageNight]]` "charges overflow" and that `manureAlerts` surfaces reconciliation/freeboard state.
- `lat.md/invariants.md#Sensing, water, waste, manure` (`:31-37`) requires bounded storage structural rules; there is no documented once-only marker.
- The prompt §3.2 requires "an overflow charge exactly once per trigger, not indefinitely".

## Source verification (source-verified)

- `src/farmbench/engine/manure-storage.ts:458-489` — per facility, `after = Math.max(0, before + generation - drawdown)`; if `after > facility.capacityKg`, `pay(next, clock, MANURE_STORAGE_KINDS[kind].overflowFineCents, ..., 'fines')` posts (`:463-469`) and a `MANURE_OVERFLOW` notice is appended with a `uniqueNoticeId` keyed by year/day/facility (`:470-487`). The returned facility is then clamped to `Math.min(facility.capacityKg, after)` (`:488`).
- There is no persisted `overflowCharged`, `lastOverflowDay`, or application-key marker on the facility or in the storage seam (`:291-338` registration shape; `state/manure-invariants.ts` / `state/invariants-extra.ts:1129-1188` validation shape).
- Consequence for the tested tactic: with no haul, `drawdown ≈ 0` and `generation > 0`, so the next night starts at exactly `capacityKg` and immediately exceeds it again → another fine and another notice. The fine is *not* free accumulation, but it is indefinite re-charging.
- `src/farmbench/engine/manure-storage.ts:911-960` — `MANURE_PROVISIONAL_FREEBOARD_PCT = 0.1`, `manureAlerts` flags `fill >= 0.8 || daysToFull <= 7` and insufficient freeboard, so the agent is warned **before** the crossing via `observe-views.ts:2889` → `buildObservation` (`observe.ts:2280`).

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** first crossing → one `fines` debit + `cash` credit, one `MANURE_OVERFLOW` notice, `levelKg` clamped to capacity. Each later night with positive generation → one additional fine and one additional uniquely-keyed notice.
- **Rejection codes:** none on the night path; this is an automatic posting. `registerManureFacility` rejects bad input with `VALIDATION_ERROR`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (`:298-318`).
- **Score effect:** cash decreases by the overflow fine each night; NAV is reduced through cash. No scoring exception is raised.

## Gap

The once-per-trigger property asserted by the prompt is not implemented. The phrase "exactly once per trigger" would require a persisted, day/facility-scoped marker equivalent to the `lease_paid`/`crp_paid:<year>` application keys used elsewhere in finance night.

## Fix direction (prose only)

1. Add a bounded `overflowMarks` (or `lastOverflowYearIndex/lastOverflowDay`) field to the storage seam and only post when the marker is absent for the current crossing.
2. Clear the marker only after a real haul or drawdown brings the level below a documented reset threshold (e.g., below `capacityKg - freeboard`), so a second, genuine crossing can charge again.
3. Keep the per-night `MANURE_OVERFLOW` notice for the ongoing state if desired, but stop repeating the cash posting; add a regression that runs several over-capacity nights with no haul and asserts exactly one `fines` posting.
