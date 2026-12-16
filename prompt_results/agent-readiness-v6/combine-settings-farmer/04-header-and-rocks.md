# Stage 4 - Header and rocks

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `configure_machine`, harvest `headerId` |
| Reachable | Pass - header must match crop scope |
| Executed | Pass (source) - mismatch refused by default |
| Effective | Pass (source) - priced mismatch only with override; rock damage posts |
| Observable/recoverable | Pass - refusal names the compatible scope |
| Settled/durable | Pass (source) - downtime sets readyTick/outOfService |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Header mismatch is 18% field loss plus 5% dockage when acknowledged | `src/farmbench/engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT`, `#headerMismatchOutcome` | SV |
| Rock ingestion costs 25,000 cents and two days when no trap is engaged | `#ROCK_INGESTION_DAMAGE_CENTS`, `#rockIngestionOutcome` | SV |
| Header wear keys off cutting hours | `src/farmbench/engine/machinery.ts#isHeaderMachine`, `#headerBreakageHazard` | SV |
| Machine capability verdict gates the binding | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | SV |
| Configure validates attachments and power | `src/farmbench/engine/machinery.ts#checkMachineConfigure` | SV |

## Trace

- Tools: `configure_machine`, `harvest_field` with `headerId`, `mismatchOverride`.
- Availability: header owned/delivered and compatible.
- Handler mutation: header condition/wear; rock downtime.
- Night: machinery system.
- Persisted state: machine outOfService/readyTick.
- Observation: mismatch refusal or priced notice.
- Ledger/NAV: repair cost after rock damage.
- Rejection/recovery: incompatible header refused unless override.

## Notes

`headerMismatchOutcome` is not live loss when activation always rejects; the source path allows it only with an explicit acknowledgement.
