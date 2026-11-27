# Stage 7 — Profit and repeatability

Stage verdict: Not verifiable from source — capital, stocking, harvest, and sale postings and both NAV bases are traceable, but no fixed-seed bounded cycle was run.

## Scope

Reconcile pond capital, stocking, care, harvest, and sale postings; include structure and fish lot in both NAV bases; restock after harvest and run a second bounded cycle through day 365; separate technical support from provisional-price economics.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | stage 1–6 entries; no profit-only tool | source-verified |
| Provider schema / fallback / aliases | n/a | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified |
| Handler | build/stock/care/harvest/sale handlers post through `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Engine mutation | `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`, `#careForFishPond`, `#advanceAquacultureNight`, `#harvestFishPond`, `#sellFish` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/systems.ts#createAquacultureSystem`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`, `#assertStateInvariants` | source-verified |
| Observation | `get_fish_pond_status`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV / scoring | pond structure resale value and fish lot inventory in `src/farmbench/engine/scoring.ts#computeDetailedNav`; `src/farmbench/engine/state/nav.ts#detailedNavSync` | source-verified |

## Positive path (source-traceable only)

Capital posts `equipment`/`cash`; stocking and care charge cash; harvest mints a graded lot; sale posts cash/other_income once. `scoreFarmRun` returns both NAV bases including pond structure and fish inventory.

## Negative / guard path

One-time stocking, one-time sale consumption, integer quantity guards, and settlement dedupe prevent duplicate cash; bankruptcy blocks further mutation.

## Unresolved checks

- No fixed-seed 365-day pond cycle, no restock/second cycle, and no terminal-state/harness-fault probe.
- Provisional-price profitability unmeasured; price is an engine constant, not catalog-backed.

## Source citations

- `src/farmbench/engine/scoring.ts#computeDetailedNav`, `src/farmbench/engine/state/nav.ts#detailedNavSync`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`

## Findings

No new source defect. Economic result: not verifiable; technical result: partial.
