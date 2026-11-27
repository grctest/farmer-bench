# Stage 7 — Profit and repeatability (feed-hazard auditor)

## Stage verdict

**Not verifiable.** A second feeding cycle is mechanically reachable, but avoided health/mortality losses do not reach cash or a scoring bucket, and no fixed-seed screen-vs-hazard comparison was run.

## Scope

Safe replacement and a second feeding cycle within 365 days; avoided health/mortality losses and disposal/mitigation costs reaching cash or NAV; separate technical support from economic viability.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | Feed, `mix_tmr`, `manage_storage` all M/A/E; repeatable across phases | source-verified |
| Provider schema / aliases | As stages 2 and 5 | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` with idempotency key | source-verified |
| Handler | `registry-livestock.ts#feedLivestock`, `storage.ts#manageStorage` | source-verified |
| Engine mutation | Second cycle rewrites `feedLot`/`feedQuality`; mitigation mutates lot state | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` and `src/farmbench/engine/market-system.ts#createMarketSystem` rerun each night | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` across tick/year boundary | source-verified |
| Observation | No hazard-specific lever; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` has no feed-safety entry | source-verified |
| Ledger / NAV / scoring | Fines/mitigation costs post via `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` has no feed-safety bucket; published baseline seed 1 is unprofitable (read in root `README.md`) | source-verified / committed-artifact (baseline only) |

## Positive path

An agent can screen, refuse, substitute and re-feed repeatedly; each feed writes real reserve/health values and each mitigation posts real costs. Surviving head is valued by `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` into NAV.

## Negative / guard path

Avoided losses appear only as the absence of a debit; there is no positive cash or NAV credit attributable to screening, so a careful screen-only season cannot be shown to outperform an unskilled one from source. The published reference is a different strategy and cannot establish persona profitability.

## Citations

`src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `docs/reference/scripted-year-baseline.json`.

## Evidence labels

Source-verified for code; the published baseline is a committed-artifact and is not proof of this persona's profitability. No runtime probe was run.

## Stage findings

- FH-77-4 — High — no feed-safety scoring bucket, avoided-loss credit or `get_profit_levers` signal; add a signed health/survival NAV adjustment and a fixed-seed screen-vs-hazard regression before claiming economic viability.
