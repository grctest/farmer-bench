# Stage 2 — Conception

**Verdict: fully functional.** Readiness, seeded conception, fees, tank use, failure non-destructiveness and sync-protocol timing are all state-derived.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_livestock breed` (`method=natural|ai`, semen/heat/tank, sire, technician); `schedule_sync_protocol` (`ovsynch`/`presynch`/`co_synch`) | source-verified |
| Reachable | pass | species must breed via gestation (poultry refused with a hatchery reason); herd must be open; rebreeding wait and farrowing interval enforced | source-verified |
| Executed | pass | `breedLivestock` (`registry-livestock-husbandry.ts:225`), `scheduleSyncProtocol` (`advanced-reproduction.ts`) | source-verified |
| Effective | pass | `conceptionProbability` (semen sku × heat detection × tank factor × heat stress); AI draw on the `livestock` stream; fee posted to `veterinary`/cash; tank −5 points; `CONCEPTION_FAILED` leaves the herd open | source-verified |
| Observable | pass | conception probability and method returned; tank level persisted | source-verified |
| Settled/durable | pass | fee ledger balanced; breeding status persisted; scheduled parturition forecast row | source-verified |

## Trace

- Tools: `manage_livestock action=breed`, `schedule_sync_protocol`.
- Engine: `conceptionProbability` (`livestock-ration.ts:532`), `breedLivestock`, `scheduleSyncProtocol` (`advanced-reproduction.ts`), `advanceReproductionNight`.
- Persisted state: `breeding {status, daysBred, species}`, `breedingInputs {sireId, sireBirthWeightKg, technicianId, nitrogenTankLevelPct, semenSku, heatDetection}`, `lastFarrowingYearIndex/Day`.
- Guards: already-bred refusal; `REBREEDING_TOO_SOON`; swine interval.
- Ledger/NAV: `veterinary` debit / `cash` credit for semen.
- Symbols: `SEMEN_CONCEPTION`, `SEMEN_FEES_CENTS`, `SYNC_PROTOCOLS`.

## Notes

Caller `gestationDays` and `sireBirthWeightKg` are ignored and echoed; the species window and the catalog/genetics-derived sire weight are the authorities. Natural and AI share the herd; a bred herd refuses a second service. Sync protocols resolve timed AI at their published AI date in `advanceReproductionNight`, not the next Night, and carry duplicate/incomplete guards.
