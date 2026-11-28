# Findings and fixes — manure storage-weather (current source)

Severity-ranked. Evidence: `[source-verified]` (file/symbol + live-caller chain), `[runtime-probed]`, `[committed-artifact]`.

## F1 — MEDIUM: pooled night fill split evenly across facilities

`advanceManureStorageNight` divides the herd-pool delta by facility count instead of allocating by capacity or herd linkage, so multi-facility farms get wrong per-facility fill even though the total is conserved. [source-verified]

- Evidence: `src/farmbench/engine/manure-storage.ts:459-466` — `generation = manureReconciliation(state).fillKg / current.facilities.length`; `drawdown` similarly divided. `lat.md/environmental-systems.md#Manure storage and valorization` promises design-capacity tracking. [committed-artifact]
- Fix: allocate `fillKg` to facilities pro-rata by `capacityKg` (or by an explicit facility→herd binding), and apply `appliedTodayKg` to the facility named on each application record.
- Verified fixed? No.

## F2 — LOW: `status` omits explicit fill fraction / freeboard / MMP cadence / turn-due fields

Stage 1 asks the agent to read these directly; the tool returns only alert IDs and raw kg. [source-verified]

- Evidence: `src/farmbench/tools/registry/manure-storage.ts:70-103` exposes `capacityKg/levelKg/daysToFull`, `dailyGenerationKg/nightFillKg` and `alerts: string[]`; the numeric detail lives in `manureAlerts` messages (`manure-storage.ts:942-1021`) and `mmpCadenceView`.
- Fix: add `fillFraction`, `freeboardKg`, `mmpCadence: {...}` and `turnDue` arrays to the `status` data block using the existing helpers, so the enabling tool can be attached per field.
- Verified fixed? No.

## F3 — LOW: compost winter gate hardcodes `'farmbench'` seed

The frozen/snow assessment behind finished-compost application uses `dailyWeather('farmbench', clock.day)`, diverging from the seeded season used by the run and by the rest of the storage system. [source-verified]

- Evidence: `src/farmbench/engine/manure-storage.ts:855`; contrast `labor-system.ts:935` which passes the session seed, and `manure-storage.ts:450-453` which receives `seed` for the compost RNG.
- Fix: thread the Night `seed` (or `ToolInvocationContext.seed`) into `applyFinishedCompost` and pass it to `dailyWeather`.
- Verified fixed? No.

## Now-fixed items (previous suspected seams resolved against current source)

- **Night system is live:** `advanceManureStorageNight` called from `finance-system.ts:147`; fill, overflow fine and compost cure all mutate state. [source-verified]
- **Single debit is enforced:** `storageDrawn !== true` filter in `appliedTodayKg` (`manure-storage.ts:440-443`) prevents double-charge. [source-verified]
- **Export is at-most-once:** `saleSettled` lot retirement at `registry/manure.ts:59-79` pays zero on retirement and `ALREADY_SETTLED` on repeat; `haulManure` is the only writer (`manure-storage.ts:58,634,674`). [source-verified]
- **Variance is state-issued:** `manureVarianceActive(state, clock.yearIndex)` gates the winter exemption; no caller boolean is read (`manure-storage.ts:854-870`). [source-verified]
- **Per-head baselines feed volume:** `dailyManureKg` uses `calibratedSpecies`/`manureForDays` (`manure-storage.ts:419-427`). [source-verified]
- **Tool is exposed/routed:** `manureStorageToolEntries` registered at `registry.ts:158`. [source-verified]
