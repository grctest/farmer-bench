# Gate 7 - Recoverable at real cost

Prompt `09-honey-bees` | Evidence: **source-verified** | Runtime: **not probed**

Feed, treat, requeen, split, reposition, clean storage and harvest-after-withdrawal must be
reachable, bounded in gain, and charged exactly once.

## Trace tuple

- **Tool/action and schema**: `manage_bees` actions `feed`, `treat`, `requeen`, `split`,
  `place`, `reposition`, `stand_upkeep`, `clean_storage`/`ventilate_storage`, `harvest`,
  `cancel_contract`; `clear_honey_residue`.
- **Registration and availability predicate**: `manage_bees` `M/A/E`; `clear_honey_residue`
  `M/A/E`; `harvest` requires Evening.
- **Handler**: `registry-livestock-bees-actions.ts#manageBeesFeed/Treat/Requeue/Split/Place/Reposition/CleanStorage`;
  `registry-apiary-upkeep.ts#manageApiaryUpkeep`;
  `registry-apiary-harvest.ts#harvestApiaryHoney`;
  `food-safety-residue-lab.ts` `clear_honey_residue`.
- **Engine mutation**: reserve/health/mite/queen/storage patches; `bees.ts` recovery branch.
- **Scheduler/Night caller**: apiary slot; treatment window and recovery applied in the tick.
- **Persisted state**: reserve, treatment, withdrawal, queen status/cap, taint, capacities,
  chore counters, ledger.
- **Observation/alert**: alerts list the action; `get_bee_treatment_guard`; `splitBlockers`.
- **Recovery action**: the actions above.
- **Buyer/disposal gate**: sale is refused while withdrawal/residue is active; hive sale and
  disposal are the exits.
- **Ledger/NAV settlement**: each action posts or moves an inventory lot; NAV reads the result.
- **Exact source symbols**: `registry-livestock-bees-actions.ts`,
  `registry-livestock-bees.ts#withApiaryChoreCount`,
  `apiary-quality.ts#apiaryChoreOvertimeOnceKey`,
  `apiary-booking-fee.ts#pollinationDepositRefundOnceKey`,
  `food-safety.ts#clearApiaryResidueViolation`.
- **Evidence class**: source-verified.

## Recovery ledger

| Action | Cost authority | Bounded gain | Once-only guard | Verdict |
|---|---|---|---|---|
| Feed | Consumes a `sugar-syrup` lot at its own value | Reserve up, dearth counter reset | Inventory lot decremented; no once key needed | Works |
| Treat | One dose lot; charged `min(lot per-dose value, 800c)` | 83% immediate, 92% cumulative; 42-day window + 14-day withdrawal | Cannot start while a treatment or withdrawal is active | Works |
| Requeen | One `requeening` lot (4,500c) | Queenright after 25 days, population recovery | Only queenless colony | Works, but cap never cleared (BE-13) |
| Split | One `colony-split` lot (6,000c) | Two colonies; daughter queenless; parent half value | `splitGate` blockers | Works, but `lastSplitTick` never written so "split recovery" is dead (BE-19) |
| Place/reposition | Cash move cost from distance and wage | New placement factor/geography; stress if unbriefed | Consumes one `hiveMovePlan` | Works |
| Stand upkeep | `2500 + 20*extraExtractionKg + 20*extraStorageKg` | Capacity and +1 health | None; repeatable and priced each time | Works |
| Clean storage | 1,200c per call | 25 points per call | No per-phase guard beyond the chore cap | **Broken (BE-11)**: double mitigation and next-tick `smokeTaintMitigationPct: undefined` crashes canonical hashing |
| Harvest after withdrawal | Extraction labour cash; capacity gate | Honey lot | Once per apiary day (`lastHoneyHarvest*`) | Works, but the lot is unsaleable (BE-12) |
| Clear honey residue | Disposal (honeyKg 0) or persisted passing re-sample | Clears the residue flag | Refused without evidence | Works |
| Cancel contract | Refund of the posted deposit | Frees colonies/seams | `pollinationDepositRefundOnceKey` | Works |

## Retry/duplicate behaviour

- Water haul uses the ledger once key `colony-water-haul:<year>:<day>:<colony>:<actionId|default>`
  and returns `ALREADY_APPLIED` on a repeat.
- Chore overtime uses `apiaryChoreOvertimeOnceKey`, so the 900c cap charge posts once per
  colony/phase.
- Contract deposit, refund and settlement each have once keys keyed on the weather-independent
  offer identity.
- Harvest is limited to one apiary day; residue disposal is once-keyed.
- **`manage_bees action=storage` has no once key**: every call charges
  `storageCostCents` again for the same carryover, so a repeated read inside one day
  double-charges (BE-16).

Result: **FAIL** - a paid, advertised recovery (`clean_storage`) corrupts the run, storage
carryover double-charges on retry, and split recovery is unreachable. Feed, treat, requeen,
split, reposition and harvest themselves are real and priced.
