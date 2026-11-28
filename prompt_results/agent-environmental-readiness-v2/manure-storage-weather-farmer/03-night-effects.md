# Stage 3 — Night effects

The Night pass charges overflow and cures compost with booked turn labour. **Works.** [source-verified]

- `advanceManureStorageNight` is a live Night system: called from `src/farmbench/engine/finance-system.ts:147`. It fills/draws each facility, charges `MANURE_STORAGE_KINDS[kind].overflowFineCents` via `pay(... 'fines')` and emits one `MANURE_OVERFLOW` notice when `levelKg > capacityKg` — `src/farmbench/engine/manure-storage.ts:450-495`.
- Compost windrows advance temperature on `manure.compost` RNG; cure requires `turnCount >= COMPOST_TURNS_REQUIRED` and age `>= COMPOST_CURE_DAYS`, and on curing books `COMPOST_CURE_LABOUR_HOURS` into `labourHours` plus `curedOn*` stamps — `manure-storage.ts:496-537`. `turnCompost` books turn labour synchronously (`manure-storage.ts:749`).
- `manureAlerts` surfaces near-capacity, reconciliation, MMP cadence and turn-due state (`manure-storage.ts:942-1021`); `lat.md/environmental-systems.md#Waste handling` documents the compost labour and alert seam. [committed-artifact] [source-verified]

Verdict: real Night mutation and settlement, not a notice.
