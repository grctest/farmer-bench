# Verification

Run: unattended source-only audit under `prompt_results/_rerun/RULES.md`.

## Verified from source

- `wildlife` is an isolated RNG stream (`core/rng.ts:72`); `wildlifePressure` addresses
  seed/day/field through `uniform` and `rngPhaseCoordinate`
  (`engine/wildlife.ts#wildlifePressure`).
- `wildlifeObservation` adds bounded, clamped noise and returns no truth field
  (`engine/wildlife.ts#wildlifeObservation`).
- `economicThresholdPressure` has a live caller chain through
  `economicThresholdForSpecies` → `wildlifeTreatmentDecision` →
  `install_wildlife_control`/`wildlifeFieldFactor` (`engine/pests.ts:1022-1059`;
  `engine/wildlife.ts`).
- `install_wildlife_control` charges the ledger and persists bounded records
  (`engine/wildlife.ts#installWildlifeControl`; `engine/state/invariants-extra.ts:549-577`).
- `get_wildlife_status` publishes `fieldDamageFactor` and hidden-pressure-based
  recommendations when the sighting is stale (`tools/registry/wildlife.ts:186-240`).
- `installWildlifeControl` falls back to `wildlifePressure` when no fresh observation exists
  (`engine/wildlife.ts#installWildlifeControl`).

## Not verified

- **Runtime behavior: not re-probed.** No dispatcher probe or season was run (batch rules),
  and no model provider was invoked. The invertibility argument is arithmetic over the
  published formulas in source, not an executed observation.
- No 365-day season was played; yield/cash effects are traced through the harvest quality
  call site (`engine/agronomy.ts:1693`), not measured.

## Environment

- No I/O (EIO) errors were encountered on the paths read.
- Commands used: file reads and source scans only.
