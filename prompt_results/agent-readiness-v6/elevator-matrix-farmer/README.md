# Elevator-matrix farmer — agent-readiness audit (v6)

## Evidence context (applies to every artifact in this folder)

- **seed:** `1` (reference evidence seed inherited from prior probes; **not re-probed** in this audit)
- **rulesetId:** `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, line 233)
- **opening scenario id:** `standard` (`src/farmbench/engine/scenario.ts#buildStartingState`, line 769 sets `configId: 'standard'`)
- **horizon:** 365 days / 1,460 ticks (4 phases/day; `README.md` line 13; `DAYS_PER_CROP_YEAR = 365`)
- **Evidence classes used:** `source-verified` (primary), `committed-artifact` (working-tree-regenerated `docs/reference/tools/*.json` schema shards, treated as dated evidence only), `historical` (prior `agent-sales-readiness-v2` elevator reports). **No `runtime-probed` evidence** — the operator forbade tests and fixed-seed dispatcher probes.

## Overall verdict

**Partially functional.**

- **Technical support:** Partially functional — the engine helpers and dispatcher path exist and are internally coherent, but the **provider-facing schemas for `schedule_delivery`, `haul_load`, and `sell_spot` strip the arguments those handlers require** (Critical), and the NPC arena books the full 5,000 bu of every receiving day so the named elevator destinations are permanently `SLOT_FULL` (Critical).
- **Economics:** **Not verifiable** — no 365-day dispatcher probe was run, and static evidence shows the booked-haul → settle loop is not reachable through the public provider tool surface for this persona. Generic reference profitability and seed-1 reference artifacts are explicitly not used as proof.

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partially functional |
| 2. Destination ranking | [02-destination-ranking.md](02-destination-ranking.md) | Partially functional |
| 3. Slot booking | [03-slot-booking.md](03-slot-booking.md) | **Not functional** |
| 4. Settlement | [04-settlement.md](04-settlement.md) | Partially functional |
| 5. Reputation | [05-reputation.md](05-reputation.md) | Partially functional |
| 6. Missed windows | [06-missed-windows.md](06-missed-windows.md) | Partially functional |
| 7. Profit | [07-profit.md](07-profit.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact file/symbol fixes, positive and negative regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — what was and was not verified, evidence discipline, and the source trace index.

## Scope

One narrow strategy only: a harvest-delivery optimizer whose edge is the elevator matrix (rank destinations, book slots, manage grade/moisture dockage, sell spot net of haul). Forward contracts, hedging, processing, direct channels, and the operator's home life are out of scope except where a delivery decision changes them.

## Top findings (summary)

1. **Critical** — `schedule_delivery` provider schema omits `bushels` and `dest`; `haul_load` omits `field_id`/`fieldId` and `dest`; `sell_spot` omits `lot_id`, `quantity`, and `scheduleHaul`. Booking, hauling, and the documented helper-driven spot path are not expressible through the exported tool schemas. (`registry.ts#mutationToolArgKeys`/`readToolArgKeys`, `docs/reference/tools/logistics.json`, `docs/reference/tools/markets.json`.)
2. **Critical** — `competitor-arena.ts#elevatorSlots` books `min(5000, 35+20+55+10 = 120%)` = 5,000 bu on every receiving day; `schedule_delivery` adds that NPC total to each destination's own capacity, so `elevator`/`spot_elevator`/`food_hub`/`direct_csa` are permanently `SLOT_FULL`.
3. **High** — `settle_elevator` applies buyer reputation twice (`settledLotPriceCents` price multiplier × `applyReputationTermsToSettlement` terms multiplier) and drops the regulator-compliance factor, while the matrix ranks with a different standing seam.
