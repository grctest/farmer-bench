# Gate 01 — Triggerable and reachable (sunflower)

Gate statement: Every sunflower omission (late planting + flowering frost, no hives, missed head-rot spray, no harvest by Nov 10, bird exposure, damp bin) is reachable through a public order or Night path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Plant/harvest/spray/store/hive orders registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration | Schemas exported | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Availability predicate | Window deadlines admit late planting penalised | `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Handler | Stand created with sunflower GDD/pollination flag | `src/farmbench/engine/phenology.ts#createCropStand` |
| Engine mutation | Sclerotinia pressure computed for sunflower stands | `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` |
| Scheduler/Night caller | Night advances GDD, pressure, spoilage | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stand, hive contracts, pound lots persisted | `cropStand.cropId = sunflower` |
| Observation/alert | Late-window + pollination-opportunity alerts | `src/farmbench/engine/bees.ts#pollinationSensitivity` |
| Recovery action | Replant/spray/hive-booking/drying reachable | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Ledger/settlement | Seed/hive/N/fuel post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — pollination and head-rot cases reachable.
Evidence class: source-verified.
