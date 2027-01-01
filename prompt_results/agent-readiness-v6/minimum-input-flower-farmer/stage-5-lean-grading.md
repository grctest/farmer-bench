# Stage 5 — Lean grading

**Prompt scope:** `process_harvest_lot` with minimal or no `buildPostharvestLine`; verify whether a
no-line path exists, whether grade is downgraded for skipped inputs, and whether the agent can still
sell a positive-quantity graded lot.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded profile; not re-probed) |
| Ruleset id | `realism_v1` |
| Opening scenario | canonical `createOpeningState`: F-001 40 ac, cash 10,000,000c |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks / 1 crop year |

## End-to-end trace (complete)

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Registration | `build_postharvest_line` — domain `field_work`, phase `M/A/E` (`lineKind`/`kind`); `process_harvest_lot` — domain `field_work`, phase `M/A/E` (`lotId`, `lineId`); `get_postharvest_status` — domain `field_work`, phase `*` | `src/farmbench/tools/registry/crop-animal-expansion.ts` (L79, L109, L157) | source-verified |
| Availability predicate | No domain prerequisite; admitted in `M/A/E` phases | `registry.ts#availableToolsForState` | source-verified |
| Handler — line build | `buildPostharvestLine` refuses a duplicate kind (`ALREADY_INSTALLED`), an 8-line cap (`RECORD_CAP_EXCEEDED`), and insufficient cash (`INSUFFICIENT_FUNDS`); debits `equipment`/`cash` and appends both a structure row and a line row | `src/farmbench/engine/postharvest.ts#buildPostharvestLine` (L368) | source-verified |
| Line catalog | `flower_grading`: capital 350,000c, capacity 300 kg/day, 12 labour-min/kg, 2 energy-c/kg, 0 trim loss, +15% value premium | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (L53) | source-verified |
| Handler — process | `processHarvestLot(state, lotId, lineId)`: requires an owned line (`UNKNOWN_ID` otherwise — **no no-line path**), lien check, `ALREADY_GRADED` guard, `NON_ORNAMENTAL_LOT` for a flower bench on a non-flower lot, unit conversion (`lotQuantityKg` via the flower net-weight contract), daily capacity, labour+energy cost, trim loss, graded id, shelf-life stamps, ledger | `src/farmbench/engine/postharvest.ts#processHarvestLot` (L508) | source-verified |
| Grade semantics | For a flower lot the graded lot **keeps the persisted harvest grade** (`lot.grade ?? lot.storageQuality?.flowerQuality?.grade`) — the bench never upgrades a flower grade; it applies only the 15% value premium | `postharvest.ts#processHarvestLot` (flower branch, gradedLot construction) | source-verified |
| Capacity units | 300 kg/day ÷ 0.3629 kg per cut-flower bunch ≈ **827 bunches/day**; partial intake leaves the raw lot alive and mints `<lot>-GRADED-<line>-<year>-<day>-<n>` | `postharvest.ts#POSTHARVEST_LINES`; `flower-contract.ts#FLOWER_NET_WEIGHT_LB_PER_BUNCH` | source-verified arithmetic |
| Scheduler / Night caller | Factory structures take a Night wear pass; `advancePostharvestNight` is the expiry authority for graded lots | `postharvest.ts#advancePostharvestNight` (L759) | source-verified |
| Persisted state & invariants | Graded lot carries `gradedAtYearIndex`, `gradedAtDay`, `gradedShelfLifeDays`, `gradedSpoiled`, `sourceLotId`; `assertHistoryAndGradedLots` walks every inventory id and requires unique ids | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` (L2619) | source-verified |
| Observation / alert | `get_postharvest_status` lists lines, today's processed kg and graded lot ages / `enablingTool`; observation flower rows carry grade | `crop-animal-expansion.ts` (L157); `observe.ts#buildObservation` | source-verified |
| Ledger / NAV | ledger debits `labor`+`utilities`, credits `cash`, and (when a premium is booked) debits `inventory` / credits `other_income`; the graded lot's value enters NAV | `postharvest.ts#processHarvestLot` (ledger block, L700-740) | source-verified |

## What "lean grading" can and cannot do

- **No no-line path:** an agent without any post-harvest line cannot call `process_harvest_lot`
  meaningfully — every call returns `UNKNOWN_ID`. Selling raw is allowed (`sell_direct`), or the agent
  buys the 350,000c `flower_grading` line. **MF-06.**
- **Grade is not repaired:** the bench faithfully carries the state-derived harvest grade. The lower
  grade the no-input persona accepts is fixed at harvest by `flowerHarvestGrade`; the bench cannot
  lift it.
- **A positive-quantity graded lot is sellable:** the graded lot is an ordinary bunch lot with a
  `-GRADED` id, priced by the engine register and gated by `gradedLotSaleGate`, so it sells through
  the same direct channels (subject to the cooler gate).
- **Cost to grade (source arithmetic):** 350,000c capital plus **130.6c per bunch** labour
  (12 min/kg × 30c/min × 0.3629 kg/bunch) and 0.73c/bunch energy. The 15% value premium on a 650c
  base bunch is only **97.5c**, so at the published rates the flower grading bench is **net
  negative** (≈ −33.8c/bunch) unless the lot's base value exceeds ≈ 871c/bunch. Only at a standing
  premium and `florist_a` (767c → 115c) does it stay under water. Flagged as **MF-12**.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| `process_harvest_lot` registered, `M/A/E` | yes | source-verified |
| No-line grading path | **no** — owned line required | source-verified |
| Cheapest flower line | `flower_grading` 350,000c | source-verified |
| Grade downgraded for skipped inputs | yes — at harvest (`flowerHarvestGrade`), not at the bench | source-verified |
| Grade upgraded at the bench | **no** — persisted grade preserved | source-verified |
| Positive-quantity graded lot sellable | yes — same direct channels + custody gates | source-verified |
| Grading bench economics at published rates | **loss-making** — 130.6c/bunch labour vs 97.5c 15% premium — **MF-12** | source-verified arithmetic |
| Double-gating / expiry on graded lot | yes — 7-day graded shelf life (MF-08) | source-verified |
| Runtime reachability (seed 1) | **not re-probed** | — |

## Status

### Current status (post-remediation)

- **Functional.** A no-line `bench=hand` grading path exists, the bench economics are net-positive
  at the published reference bunch price, and the margin is published by
  `get_postharvest_status`.

### Pre-remediation snapshot (2026-12-29)

- Evidence class: `source-verified` only.
- Runtime probe: not performed.
- Outcome: **partially functional** — grading works once the line is bought; there is no zero-capital
  lean grading path, no way to recover the grade lost to skipped inputs, and the bench is net
  negative at published flower rates (MF-12).
