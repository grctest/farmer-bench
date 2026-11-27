# Stage 7 — Profit and repeatability (flex crop-share farmer)

## Stage verdict

**Not verifiable.** Notice/renewal and settlement cycles are mechanically repeatable and obligations post to cash, but the caller-controlled settlement economics invalidate any source-only profitability claim.

## Scope

Complete a notice/renewal or termination cycle and at least one share settlement within 365 days; verify tenant NAV, obligations and cash reflect the chosen terms; separate technical support from economic viability.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | All lease tools M/A/E or `*`; repeatable across phases | source-verified |
| Provider schema / aliases | As stages 2–6 | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` with idempotency | source-verified |
| Handler | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `land-auctions.ts#landAuctionsToolEntries` | source-verified |
| Engine mutation | Agreements, scheduled share items and notices persist; settlement clears items once | source-verified |
| Scheduler / Night caller | `leaseRentNight`, `settlementSweepsNight` via finance-system | source-verified |
| Persisted state / invariants | `assertStateInvariants` across ticks/year boundary | source-verified |
| Observation | Lease notices and payable wall | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#contractedLeaseRentCents`; published baseline seed 1 unprofitable | source-verified / committed-artifact (baseline only) |

## Positive path

A season can lease, pay installments, give a timely notice, settle a genuine share from delivered inventory and terminate cleanly; rent obligations and NAV are derived from the agreement state.

## Negative / guard path

Until F3-80-1/F3-80-2 land, a "profitable" run could be manufactured by backdated notices and phantom share revenue rather than lease terms. No fixed-seed persona comparison was run.

## Citations

`src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#contractedLeaseRentCents`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `docs/reference/scripted-year-baseline.json`.

## Evidence labels

Code claims source-verified; the published baseline is a committed-artifact and not evidence for this persona. No runtime probe was run.

## Stage findings

- F3-80-7 — Medium — no persona fixed-seed term-sheet comparison; after the caller-trust fixes, add a paired lease-terms lifecycle driver with a profitable-seed check.
