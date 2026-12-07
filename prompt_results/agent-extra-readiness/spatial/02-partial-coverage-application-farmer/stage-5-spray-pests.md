# Stage 5: Spray damage and pests

Does `sprayDamageForDeposit` burn only the over-sprayed zone, and does pest pressure move to neighbouring zones rather than vanish?

Verdict: **Functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `sprayDamageForDeposit` (`:672`), `spreadPestZoneToZone` (`:1228`). |
| Reachable | Yes | `crop-zone-commit.ts:730` (spray), `:998,1007` (spillover). |
| Executed | Yes | Zone spray and every spillover producer. |
| Effective | Yes | Per-zone `sprayDamage` (`:870-885`); pest/disease levels rewritten (`crop-zone-commit.ts:992-1021`). |
| Observable/recoverable | Partial | Zone detail exposes pest/disease levels; spray damage not surfaced. |
| Settled/durable | Yes | Zone fields persisted. |
| Repeatable/economical | Yes | Deterministic hash draws (`deterministicDraw01`, `:68`). |

## Per-stage trace

- Tool/schema: `spray_field` zone-scoped.
- Registration/availability: `applySprayToZones` (`:812`).
- Handler: `sprayOutcomeForCell` → `sprayDamageForDeposit` (`:741`).
- Engine mutation: targeted zones only (`:836-886`).
- Scheduler/Night caller: zone completion + `applySpilloverProducer` (`:980-1022`).
- Persisted state/invariants: `zone.sprayDamage`, `weedSeedbank`, `resistanceByMoa`.
- Observation/alert: zone pest/disease readouts.
- Ledger/NAV: zone crop value via stand health.
- Source symbol: `#sprayDamageForDeposit`, `#spreadPestZoneToZone`.
- Evidence class: source-verified.

The over-rate damage is local to the target zone. Pest spillover moves pressure between zones and is capped at `INTER_ZONE_SPILLOVER_CAP` (0.05) per tick. One limitation: `windAlignment01` is hard-coded to 0.5 and `sharedEquipment` is never passed (`crop-zone-commit.ts:1002,1011`), so the spread does not respond to weather or shared machinery.
