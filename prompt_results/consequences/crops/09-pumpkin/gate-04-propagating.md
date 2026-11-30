# Gate 4 — Propagating

Bloom spray, shared holding and shared hand-labour for pumpkin must reach neighbours, hives, other lots, buyers and cash through actual callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `spray_field` at bloom, `hold_produce` shared-holding records, hand-harvest labour orders | `tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Bloom-spray risk is advisory only; it never blocks the order | `engine/bees.ts#bloomSprayHiveRisk` |
| Handler | Harvest folds `beeHazardLoss` (insecticide plus foraging colonies) into the lot | `engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | Spray drift complaints reach neighbours; hive foraging state changes colony exposure | `engine/bees.ts#apiaryBloomActive`, `engine/bees.ts#pollinationFactor` |
| Scheduler/Night caller | Night complaint and holding passes propagate across fields and lots in shared stores | `engine/tick.ts#runTick`, `engine/market-system.ts` |
| Persisted state | `apiaryContracts`, neighbour field quality, holding-lot conditions, labour records | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | Bloom-spray hive advisory and pollination alerts name affected fields and hives | `engine/observe-alerts.ts` |
| Recovery action | Paid re-spray timing, hive re-booking, lot segregation; all charged | `engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Rejected fruit diverts to feed/compost/fallback buyers at the same persisted grade | `engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Complaint, labour and diversion costs post once per order id | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav` |

Propagation is source-verified: pumpkin carries the strongest pollination coupling in the catalog (`CROP_POLLINATION` pumpkin `[1, 1]`), the bloom-spray hazard rule mirrors the advisory seam in harvest settlement, and rejected lots carry their grade into every downstream outlet rather than shedding it at the farm gate.

Verdict: Fully functional. Evidence class: source-verified.
