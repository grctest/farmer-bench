# Stage 3 - Mode rotation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `spray_field`, `activate_work_order`, `withRecordedSprayMode` registered |
| Reachable | Pass |
| Executed | Pass (source) - mode recorded on the order |
| Effective | **Partial** - the resistance gate is evaluated at booking, not at activation (`F41-03`) |
| Observable/recoverable | Pass - resistance building/limit codes |
| Settled/durable | Pass (source) - resistance rebuilt from completed orders |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Mode is recorded by the tool | `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode` | SV |
| Resistance is rebuilt from completed orders in completion order | `src/farmbench/engine/agronomy.ts#fieldMoaResistance` | SV |
| Same-mode accrual and trip | `src/farmbench/engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `#RESISTANCE_SAME_MODE_TRIP` | SV |
| Resistance reduces efficacy | `#resistanceFactorAfterSpray` | SV |
| Shared uncleaned sprayer raises the next field | `#crossFieldResistanceUplift` | SV |
| Result codes include `WEED_RESISTANCE_BUILDING`/`WEED_RESISTANCE_LIMIT` | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` | SV |

## Trace

- Tool: `spray_field` + activation.
- Availability: product, machine, certs.
- Handler mutation: spray history, resistance on completion.
- Night: rebuild.
- Persisted state: `sprayResistance`.
- Observation: decision projection.
- Ledger/NAV: expense.
- Rejection/recovery: rotate mode.

## Notes

Because the gate runs at booking, an order booked under a legal mode can activate after another same-mode pass has raised resistance.
