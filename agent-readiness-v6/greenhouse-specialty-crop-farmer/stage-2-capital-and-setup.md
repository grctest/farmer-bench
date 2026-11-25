# Stage 2 — Capital and setup (greenhouse)

**Stage verdict:** Partially functional.

**Scope:** `build_protected_structure`, `manage_greenhouse enable/climate` with `vent`/`heat`/`closed`; capital and NAV-bearing structure records, field eligibility, frost buffer, Night energy billing, humidity drift and condition recovery.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified | Setup tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Generated. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Cash/field gate. |
| Handler | `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate` (57), `#setGreenhouseClimate` (87) | source-verified | Climate state writes. |
| Engine mutation | `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure` (144), `#protectedYieldFactor` (126), `#frostBufferC` (92) | source-verified | Structure/capital record. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`advanceGreenhouseNight`) and `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight` (224) | source-verified | Night energy/humidity. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState` (849) | source-verified | Field bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Structure/climate alerts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Capital/energy postings. |

## Positive path

Building a structure posts capital, records a NAV-bearing asset, and enables nightly climate control with energy billing; `frostBufferC` and `protectedYieldFactor` read the persisted structure.

## Negative / guard path

Duplicate structure installation and out-of-bounds fields are rejected by the build handler/assertion; whether the yield multiplier is consumed by live crop settlement was not runtime-probed, so no effectiveness claim is made.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
