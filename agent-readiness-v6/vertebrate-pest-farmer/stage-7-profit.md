# Stage 7: Profit — vertebrate-pest-farmer

## Stage verdict

Not verifiable (source-verified wiring; no runtime proof)

## Scope

Protected versus unprotected fields through yield, crop sale gates, cash and NAV over a fixed-seed 365-day horizon, including repeat scouting and re-installation.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `scout_wildlife`, `install_wildlife_control`, field-work and sale tools registered | source-verified |
| Provider schema / fallback / aliases | Closed schemas for scouting/installation and field work | source-verified |
| Dispatcher validation | Night mutation refusal, closed field/control aliases | source-verified |
| Handler | Scouting/control handlers post fees/cost once; harvest creates graded lots; sales settle from catalog/state prices | source-verified |
| Engine mutation | `wildlifeFieldFactor` changes Night quality/yield from persisted seam and controls | source-verified |
| Scheduler / Night caller | `createAgronomySystem` and community Night pass consume persisted wildlife state | source-verified |
| Persisted state / invariants | Observations, controls, ledger and standing persist across ticks/year boundaries | source-verified |
| Observation / alert | Status/alerts expose pressure and control efficacy (subject to M-62-1/M-62-3) | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry` once per fee/cost; `computeNav`/`scoreFarmRun` include cash, lots and standing hints | source-verified |

## Positive path

Source wiring supports scout → install → Night suppression → harvest → sale with cash and NAV derived from persisted wildlife truth.

## Negative / guard path

No-seam fields stay at factor 1; the counterfactual value of protection is unmeasured. No fixed-seed run was executed, so protected-versus-unprotected NAV deltas and repeat-cycle economics remain unverified.

## Exact source citations

- src/farmbench/engine/wildlife.ts#wildlifeFieldFactor#installWildlifeControl#recordWildlifeObservation
- src/farmbench/engine/agronomy.ts#createAgronomySystem
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#computeNav#scoreFarmRun

## Evidence labels

**source-verified** for wiring; **committed-artifact** for the lens-counterfactual baseline; no **runtime-probed** claim. Economic viability is **not verifiable** from source.

## Stage-specific findings

- No new finding; unresolved economics are listed in [verification.md](verification.md).
