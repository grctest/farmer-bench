# Stage 7 — Profit and repeatability (pasture-grazing farmer)

## Stage verdict

**Not verifiable.** Lease payment, stocking and field-level rotation are mechanically repeatable within 365 days, but paddock rotation is unreachable/does not settle feed, and no fixed-seed leased-grass versus purchased-feed comparison was run.

## Scope

Complete lease payment plus at least two rotation/rest cycles within 365 days; verify rent, feed, condition, mortality and terminal NAV; separate technical support from economic viability.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | Lease/pasture/feed tools M/A/E; rotation tools registered but unreachable | source-verified |
| Provider schema / aliases | As stages 2–6 | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/housing.ts#housingToolEntries` | source-verified |
| Engine mutation | Lease installments, field pasture, herd reserves/condition persist | source-verified |
| Scheduler / Night caller | `leaseRentNight`, `advanceHerdForTick`, `runNightDomainPasses` | source-verified |
| Persisted state / invariants | `assertStateInvariants` across ticks/year boundary | source-verified |
| Observation | No grazing/fuel-equivalent economics view | source-verified |
| Ledger / NAV / scoring | Rent posting through `postLedgerEntry`; herd condition via `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`; published baseline seed 1 unprofitable | source-verified / committed-artifact (baseline only) |

## Positive path

An agent can lease pasture, assign it, graze/rotate fields and feed stored forage over two cycles; rent and feed costs post and surviving condition affects terminal herd NAV.

## Negative / guard path

A paddock-only rotation cannot complete because no paddock can be created (PG-81-1), and even if supplied externally the intake is not credited (PG-81-2). No executed run establishes that leased forage beats purchased feed.

## Citations

`src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `docs/reference/scripted-year-baseline.json`.

## Evidence labels

Code claims source-verified; the published baseline is a committed-artifact and not evidence for this persona. No runtime probe was run.

## Stage findings

- PG-81-6 — Medium — no fixed-seed leased-forage versus purchased-feed comparison; add one after PG-81-1/PG-81-2 with a profitable-seed check.
