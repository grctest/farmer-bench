# Gate 5 — Persistent

**Verdict: Partial** (source-verified)

**What persists correctly:**

- `field.cropStand` persists across the crop-year boundary; there is no stand clear on day 365 (only an expired perennial stand clears in `advanceFieldCrop`).
- `field.fieldHistory` persists as a bounded series; `rotationPathogenPressure` and `diseaseIntervalInoculum` recompute from it rather than latching pressure.
- `field.residueKgHa`, `plowRequiredNext`, `weedSeedbank`, `phosphorusStratification`, `compaction` and `soilN` all survive the year boundary.
- `field.proteinInputs` persists (this is both a persistence and a correctness problem — F3).
- Stored-lot `wetHoldingHours`, `storageQuality`, `grading`, `germinationPct`, `donRiskPct` and `heatDamageApplied` survive ticks and snapshot/restore.
- Sales, receivables, `elevator.settlements` and ledger postings are durable state.

**What does not persist as required:**

- **Skipped barley harvest legacy (F4).** No unharvested marker is written for barley (`UNHARVESTED_HISTORY_MARKERS` excludes it), so after a missed harvest the only memory is the still-standing `cropStand`. If the agent calls `terminate_crop`, the stand is cleared and no `fieldHistory` row remains to carry the failure into the next season; `unharvestedCarryoverFitnessFactor` is therefore neutral for barley.
- **`proteinInputs` never cleared (F3).** A prior barley season's protein record persists into a later year/crop, so the field can carry a stale protein spec into a new barley harvest with no N applied that year.

**Year-boundary check:** at day 365 / year rollover there is no silent reset of `cropStand`, `fieldHistory`, `residueKgHa`, `soil`, `plowRequiredNext` or stored lots; the missing piece is the documented unharvested marker for barley.

Also noted: `field.proteinInputs` being persistent is not a reset bug but a **failure to reset** — see F3.
