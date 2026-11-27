# Stage 4 — Yield contribution

Verdict: **Fully supported by source** for the yield mechanic; **defective cash direction** for the pollination-service revenue (F100-01).

## Public tool, schema and registration

No dedicated tool: yield contribution is a Night/flowering settlement and a harvest-completion settlement, not an agent action. Callers are `settleFieldWeatherAndSoil` consumers in `engine/agronomy.ts:893` (flowering tick) and `engine/crop-completion.ts:2127` (harvest).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | n/a | Engine settlement, not a tool |
| Reachable | Pass | Rented colonies need an accepted contract and a field seam (source-verified) |
| Executed | Pass | `canonicalPollinationFactor` called at flowering and harvest with rented hive credit (source-verified) |
| Effective | Pass | `pollinationFactor` feeds `pollinationFactor:` into crop stand settlement (`agronomy.ts:1537`) and multiplies harvest `valueFactor` (`crop-completion.ts:2170`) (source-verified) |
| Observable/recoverable | Pass | `rentedHivesForField` also feeds `observe-alerts.ts:1985` and `observability.ts:671` (source-verified) |
| Settled/durable | Fail (cash) | `settleApiaryTick` posts `contractor_expense` debit / `cash` credit for every settlement (`bees.ts:1591-1607`); `cash` is an asset so a credit reduces cash (`ledger.ts:217`). Colony rental is booked as an outflow, never as revenue. |
| Repeatable/economical | Not verifiable | No fixed-seed 365-day run was performed; source arithmetic shows a cash debit, so the persona cannot earn fee revenue as modelled. |

## Trace

`pollinationFactor` (`engine/bees.ts:574`) returns `1` for zero-sensitivity or missing density, otherwise `1 + 0.15*sensitivity*(2*coverage*forage - 1)` clamped to `[1-0.15*sensitivity, 1+0.15*sensitivity]`; `pollinationSensitivity`/`requiredHivesPerAcre` are catalogued per crop (`bees.ts:509-539`). `rentedHivesForField` (`bees.ts:689`) counts only contracted, living, health-weighted colonies seamed to that field; `agronomy.ts:893` adds them to `onFarmHiveCount` for the flowering factor and `crop-completion.ts:2131` adds them at harvest. The no-delivery booking-fee share settles only as kind `booking` (`bees.ts:1527-1558`), with a distinct `deliveryBasis` string, so no full fee is paid without live colonies.

Finding **F100-01 (High)** is recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
