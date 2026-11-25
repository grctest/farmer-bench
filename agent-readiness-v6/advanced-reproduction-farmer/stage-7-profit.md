# Stage 7 — Profit

## Stage verdict

Not verifiable. Source shows real fee postings, head-gain paths and a live gestation/birth chain, but no fixed-seed 365-day assisted-reproduction run was executed and committed artifacts carry no assisted-reproduction profitability band; no source-only claim of persona profitability is admissible.

## Scope

Compare assisted, failed, repeated and omitted protocols through conceptions, births, productive head, fees, cash and NAV within 365 days; report technical support and economics separately.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Booking and transfer tools are M/A/E (`src/farmbench/tools/registry/advanced-reproduction.ts:16-81`). | source-verified |
| Provider schema / fallback / aliases | See stages 2 and 4. | source-verified |
| Dispatcher validation | See stage 2. | source-verified |
| Handler | Protocol and transfer handlers post fees through `#pay`. | source-verified |
| Engine mutation | `scheduleSyncProtocol` 32k/26k/38k cents; `transferEmbryo` 250k cents; conception via `conceptionProbability × efficacy`; head gain via `advanceHerdGestation`. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` :553 and `src/farmbench/engine/livestock-tick.ts:535`. | source-verified |
| Persisted state / invariants | Protocol/transfer records bounded; `assertStateInvariants` and `assertExpansionState` (via `invariants-extra.ts`) on each tick. | source-verified |
| Observation | `get_advanced_reproduction_status`, `get_herd_status`, `get_observation`. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`. | source-verified |

## Positive path

A fixed-seed season books protocols, resolves timed AI, transfers embryos and calves out assisted pregnancies; fees post once and surviving productive head raises terminal NAV.

## Negative / guard path

Failed cycles waste protocol fees; repeated transfers to the same recipient are blocked while `bred`; omitted protocols leave fees unspent but also no assisted head gain.

## Citations

`src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS`, `#scheduleSyncProtocol`, `#transferEmbryo`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `docs/reference/scripted-year-baseline.json` (committed artifact, no assisted band).

## Stage findings

- **AR-06 — Low:** economics remain unresolved without a persona-specific fixed-seed counterfactual; committed artifacts only publish scripted-driver NAV/profit flags, not assisted-reproduction margins.
