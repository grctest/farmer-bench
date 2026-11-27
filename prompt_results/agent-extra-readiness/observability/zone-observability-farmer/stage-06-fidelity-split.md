# Stage 6 — Fidelity split

**Claim under test:** confirm these slices are empty in standard and standard observations are unchanged.

**Source-verified.** `src/farmbench/engine/realism/zone-observation.ts` module header (lines 1–8) states that every reader is a pure reader over truth absent in standard, so standard observations are byte-identical with the module present or absent. `#zoneWorkOrderSlice` (lines 22–32) spreads only defined keys, so a legacy work order without `zoneId`/`zoneProgress`/`coverage.doneAcres` gains no fields. `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` iterates `field.zones ?? []`, `herd.cohorts ?? []` and `herd.individuals ?? []`, so a standard state yields no alerts. `src/farmbench/engine/state/nav.ts` / `zoneCropValues` fallback is described in `lat.md/engine-support.md#Zones and spatial readers` line 73: returns null for absent zone stands so scoring falls back to the field stand with no double count. `lat.md/spatial-realism.md` line 5 names `gridTickEnabled` as the gate.

**Runtime-probed.** `--seed 1` canonical opening: `buildZoneAlerts(state)`, `zoneBriefingAlerts(state)` and zone-sourced `Observation.alerts` were all empty. I did **not** run a byte-for-byte comparison of `buildObservation` with the realism module loaded vs unloaded (module loading is static in this codebase), so the "byte-identical" claim is **source-verified by construction, not runtime-proven**.

**Verdict:** PASS on emptiness (source + probe); byte-identity NOT PROBED. Finding F2 (Low).
