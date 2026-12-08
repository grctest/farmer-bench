# Stage 1 — Identity, service ID and discovery

**Gate verdict: Fully functional** (source-verified).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | One registry entry `manage_bees` in `apiaryToolEntries`, `src/farmbench/tools/livestock/apiary.ts:42-54`; registered via `registry.ts:199`. |
| Reachable | Pass (source) | Phase `M/A/E` (`apiary.ts:49`). `manage_bees` is not in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:734-744`), so no livestock-domain gate applies. Corrected in the enhancement pass: the original "Conditional" claim was wrong. |
| Executed | Pass (source) | `invokeApiaryTool` dispatches `offers`/`accept_contract`/`cancel_contract`/`inspect_contracts` to `manageApiaryContracts` (`apiary.ts:18-27`). |
| Effective | Pass | Contract state and seams are consumed by the apiary tick and agronomy. |
| Observable | Pass | Neighbour surfaced by `observe-views.ts:602,2723`; opportunity text `profit-opportunities.ts:153-155`. |
| Settled / durable | See stage 10 | Not this stage. |
| Repeatable | See stage 12 | Not this stage. |

## Trace

- **Tool / schema:** `manage_bees`, domain `apiary`, action `manage`, phase `M/A/E`
  (`apiary.ts:46-53`). Contract args are admitted through the schema fallback
  list containing `offerId`, `hiveCount` (`src/farmbench/tools/input-schema-fallbacks.ts:824-825`).
- **Identity:** neighbour `neighbour-apiary` = "Willow Creek Apiary", kind
  `beekeeper`, `distance_km` 0.6, bearing west, standing 50
  (`src/farmbench/catalog/data/community/neighbours.json:28-38`).
- **Not a bookable specialist:** there is no tool named after the apiary. The
  booking surface is only the `manage_bees` contract actions. The counterparty
  key exists for reputation: `COUNTERPARTY.beekeeper` (`src/farmbench/engine/reputation.ts:35`).
- **Discovery:** neighbour standing/distance live in `state.neighbours` and are
  projected into observations and the pollination profit opportunity.
- **No forged identity:** `accept_contract` never reads a provider name or
  standing from the caller; the offer is rebuilt from engine state and the
  apiary catalog (`registry-apiary-contracts.ts:323-331`).
- **Source symbols:** `apiaryToolEntries`, `invokeApiaryTool`,
  `manageApiaryContracts`, `COUNTERPARTY`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

No identity defect found. The apiary is a neighbour counterparty, not a
provider tool, which matches the intended design.
