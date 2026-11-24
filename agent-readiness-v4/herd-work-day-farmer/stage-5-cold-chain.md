# Stage 5 — Cold chain (v4)

**Fixed (HW-11/HW-13, carried and improved).** The fridge warms only without power, accumulates excursions, and `vaccineEfficacy` now reaches zero after enough excursions — the old 0.5 floor is gone (`engine/herd-work.ts:327-366`). The efficacy roll flips `husbandry_task vaccinate` to ineffective (`tools/registry/animal-care.ts:685-799`), and `herdWorkAlerts` publishes a high-severity fridge alert (`engine/herd-work.ts:395-402`).

**Still open (HW-12).** `advanceHerdWorkNight` no-ops while `extendedSystems.herdWork` is undefined (`engine/herd-work.ts:357`), so a farm that never books a session has a permanently perfect cold chain. **Fix:** create the seam lazily. Source-verified, runtime not re-probed.
