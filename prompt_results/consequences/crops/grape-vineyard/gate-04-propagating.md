# Gate 4 — Propagating (grape vineyard)

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. No runtime probe authorized.

**Verdict: Partial.** Block decisions propagate into the NAV structure, the shared owner-hour budget, fruit lots, the lien guard and successor field history through real callers. Two propagation paths are missing or dead: in-season disease spread between standing blocks, and the agronomy quality path for pure blocks.

## Trace tuple

| Element | Value | Evidence |
|---|---|---|
| Public tool/action and schema | All seven perennial mutations plus `get_field_status` / `get_perennial_status` | source-verified |
| Registration / availability predicate | `M/A/E` mutations, `*` reads, no state predicate | source-verified |
| Handler | `registry/perennial-blocks.ts` | source-verified |
| Engine mutation | Block/structure/inventory/ledger/history writes listed in gate 2 | source-verified |
| Scheduler / Night caller | `agronomy.ts:1370` (injury stamp), `structure-wear-night.ts:15` (monthly wear), `events.ts:1189` (storm), `events.ts:990-1002` (structure fire) | source-verified |
| Persisted state | Block, structure, lot, field history, field harvest/removal marks, ledger | source-verified |
| Observation / alert | `observe-views.ts:5049` alert fan-in; `observe-alerts.ts:3904` block view | source-verified |
| Recovery action | Prune/thin/harvest/sell/remove | source-verified |
| Buyer / disposal gate | Sale consumes the lot; disposal consumes at 2,500¢ | source-verified |
| Ledger / NAV settlement | `structures` NAV bucket + `environmentalQuality.structureConditionCents`; inventory bucket for fruit; cash via ledger | source-verified: `scoring.ts:431-458,574-577,790-796,949-971` |
| Exact source symbols | `perennialBlockFactor`, `blockStructureId`, `perennialBlockValueCents`, `orchardReplantSuccessorPressure`, `rotationPathogenPressure`, `ROTATION_PATHOGEN_HOST_GROUPS`, `structureNavBasisCents`, `structureWriteDownCents`, `perennialCapacityGate`, `PERENNIAL_OWNER_HOURS` | source-verified |
| Evidence class | source-verified | — |

## Propagation paths actually traced

| From | Path | Lands in | Live? |
|---|---|---|---|
| `establish_perennial_block` | `establishBlock` appends `PERENNIAL-<fieldId>` to `state.structures` | NAV `structures` bucket (`computeNav`) | Yes |
| Structure condition | `structuresWearNight` → `applyStructureConditionWrite` (stamps `fullResaleValueCents`) | NAV `structures` (full basis) + `environmentalQuality` negative write-down = resale | Yes (source-verified) |
| Storm/fire | `events.ts` `applyStructureWeatherDamage` on all structures, fire −25 on one | NAV, salvage at removal | Yes |
| Paid care | `applyBlockWork` posts `labor`/cash and patches stamps | cash and next harvest factor | Yes |
| Care owner hours | `chargePerennialHours` increments `wellbeing.workedHoursToday` | shared 12 h/day cap with builds, repairs, machinery, manure, advice (`perennialCapacityGate`, `OWNER_OPERATOR_BANDS.maxHoursPerDay`) | Yes |
| Harvest | `harvestBlock` appends `FRUIT-<fieldId>-<year>` | inventory NAV; `sell_perennial_fruit` → cash | Yes |
| Sale | `postLedgerEntry(cash/crop_sales)` + `consumeInventoryQuantity` | cash and inventory | Yes |
| Removal | `removeBlock` writes a `fieldHistory` row carrying `diseasePressurePct` and `lastPerennialRemovalYearIndex` | `orchardReplantSuccessorPressure` at next establishment | Partly: successor read exists, but disease has no in-run source (gate 5/F3) |
| Block → other blocks | None except the shared owner-hour budget | — | No direct cross-block biology |
| Block → annual successor | History row is `grape`, host group `orchard_replant`; a non-orchard annual crop's `rotationPathogenPressure` counts only its own crop/group | rotation quality | Weak: no pathogen carry to non-orchard crops |
| Block → lien holder | Structure lien checked at `removeBlock`; lot lien checked at `sellPerennialFruitLot` | refusal | Yes at sale/removal; **not** at donation/disposal (F: lien bypass) |
| Agronomy factor | `perennialBlockFactor(stampedField, …)` at `agronomy.ts:1845` feeds `physicalQuality`; for a pure block the stand is absent, so `advanceFieldCrop` and `withStandTelemetry` return the field unchanged | nothing persisted | Dead for pure blocks; the real consumer is `harvestBlock` |

## Gate-specific notes

- The block structure is the block's NAV carrier. It is included in the `structures` bucket and, once worn, split across the structures bucket and the signed environmental-quality write-down so the net equals the condition-scaled resale. Forced liquidation applies the 0.5 structures haircut; the block is not in the `perennial` crops bucket.
- Removing the block releases the structure through a cash/`equipment` posting, not a `structures` posting (see the ledger finding in gate 9).
- No `grape`-specific disease spread exists between two standing blocks: `recordBlockDiseasePressure` has no caller, and no pest/adjacency path writes a block's `diseasePressurePct`.
