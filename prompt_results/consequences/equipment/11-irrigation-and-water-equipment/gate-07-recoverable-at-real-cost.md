# Gate 7 - Recoverable at real cost

Irrigation, winterisation, pivot/well/pump repair, burst repair and drainage
must be reachable, bounded and charged once without erasing history. All rows
are **source-verified** unless marked.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `irrigate_field`, `winterise_irrigation` / `manage_water_ops winterise`, `manage_water_ops pivot/trough/heater/frost`, `repair_burst_pipe`, `repair_infrastructure_asset`, `repair_structure`, `manage_livestock water repair`, `repair_tile`, `recalibrate_sensor`, `repair_machine` |
| Registration/availability predicate | Phase `M/A/E`; repair_structure requires a completed construct order bound to a loader; repair_burst_pipe requires a stamp |
| Handler | `water-operations.ts`, `infrastructure.ts`, `machinery-repair.ts`, `registry-livestock.ts` |
| Engine mutation | `applyWinteriseCompletion`, `clearBurstFromField`, `repairInfrastructureAsset`, `servicePivot`, `installTroughHeater`, `checkStockWater`, `recalibrateSensor` |
| Scheduler/Night caller | `labor-system.ts#runNightDomainPasses`; `agronomy.ts` burst; `automation.ts` infrastructure |
| Persisted state | Winter stamp, burst stamp/marker, asset condition/failure, pivot uniformity, heated troughs, sensor drift/accuracy, structure condition |
| Observation/alert | `get_winterisation_status`, infrastructure status, notice codes |
| Recovery action | The actions listed above |
| Buyer/disposal gate | Repaired asset resale/NAV follows condition |
| Ledger/NAV settlement | Balanced postings per action; NAV re-prices condition |
| Exact source symbol | `src/farmbench/tools/registry/infrastructure.ts` (`repair_burst_pipe` entry) |
| Evidence class | source-verified |

**Verdict: PARTIAL.** Every named recovery exists and is charged once, but two
of them are economically inverted or bypassable, and the spill recovery is
unreachable.

## Recovery costs and once-only proofs

| Recovery | Cost | Once-only guard |
|---|---|---|
| Irrigation pumping | `irrigationEnergyCostCents` at the right's tariff (≈54c for 10 mm over 40 acres at 0.65 efficiency, 12c/kWh) | Ledger posting per completion |
| Winterisation | 6,000c `utilities`/`cash` | `winterisationStatus` check returns `ALREADY_CONTAINED` before the fee is posted |
| Pivot service | 6,000c `repairs`/`cash` | `ALREADY_CONTAINED` at uniformity 100 |
| Burst repair | 65,000c posted by Night once per field-year; the repair tool clears for free when `burstCostPosted` | Ledger once key `settlement:burst-irrigation-repair:<field>:<year>`; `clearBurstFromField` removes the marker |
| Well/pump repair | 15,000c (15% of the 100,000c registration) | `NO_REPAIR_NEEDED` when not failed and condition 100 |
| Water-system repair | `max(25,000, basis × gain / 100)` via `manage_livestock`; or `repair_structure` with a construct order | Condition set to 100; `STRUCTURE_AT_FULL_CONDITION` when at 100 |
| Trough heater | 3,500c | `ALREADY_CONTAINED`; cap 16 |
| Ice-breaking | 600c | Charged only when frozen and affordable; the notice discloses when it was not charged |
| Sensor recalibration | 3,500c | Drift retained share 0.25; `EXPIRED` sensors refused |
| Frost protection | 18,000c | One arm per field per target night; 4 per night, 24 retained |
| Drainage | `repair_tile` tool cost from persisted tile state | Tool-owned |

The winterisation/burst asymmetry is deliberate and bounded: 6,000c to
winterise versus 65,000c plus a 21-day out-of-service window to repair
(`WINTERISATION_COST_CENTS`, `BURST_PIPE_REPAIR_COST_CENTS`,
`BURST_REPAIR_WINDOW_DAYS`).

## Recovery defects

1. **Free pivot service bypass.** `inspect_pivot` with `service: true`
   (`field-work.ts`, order 15.16) sets `pivotUniformityPct` to 95 with no ledger
   posting, while `manage_water_ops pivot` charges 6,000c for at most +8 points
   through `servicePivot`. The free path undercuts the priced one.
2. **Frost protection is charged but misapplied.** The 18,000c arm resolves
   after agronomy and is consumed the next Night as a 0.7/0.85 thermal-quality
   multiplier (see Gate 4 and `findings-and-fixes.md` FB-11-02). The paid
   recovery does not reliably recover the frost loss.
3. **Winterisation fee precedes completion.** `createWinteriseIrrigationWorkOrder`
   posts the 6,000c before activating the order; a queued order later
   auto-cancelled (21-day paused carry-over) leaves the fee paid with no winter
   stamp.
4. **Burst-spill cleanup is unreachable.** `applyBurstSpillContainmentIfEnabled`
   / `clearBurstWithSpillContainment` have no tool caller, so the 8,000c cleanup,
   spill record and reportable notice can never be produced from the public
   surface (`findings-and-fixes.md` FB-11-04).
