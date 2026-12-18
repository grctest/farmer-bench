# Stage 4 — Spray breach

**Strategy question:** does `contractBloomSpray` price a bloom spray beside rented hives through
standing, fee docket and colony health — not just a notice?

**Stage verdict: PARTIAL.** The fee/standing/colony-health side is live and state-derived for
annual flowering fields, but the breach never reaches the fruit grade and cannot fire on a
pure orchard block at all. Finding F106-02 (Medium, still open at its current owner).

## Evidence matrix

| Claim | Source symbol (current) | Class | Result |
| --- | --- | --- | --- |
| Breach evidence is derived from persisted work orders, not a caller label | `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` (`:150-181`) | source-verified | Pass — needs `operation === 'spray'`, `effectData.kind === 'spray_field'`, status `active|complete`, and `lastProgressTick ?? createdTick` inside the contract year/day window |
| Undelivered pass is not a breach | same (`:167-177`) | source-verified | Pass — pending/cancelled orders are excluded |
| Breach docks the apiary fee and standing | `src/farmbench/engine/apiary-quality.ts#beekeeperFallout` (`:1061-1078`), `src/farmbench/engine/bees.ts:1745-1765`, `:1783-1787`, `:1858-1865` | source-verified | Pass for annual contracts — `feeDockShare = 0.25` + `standingHit = 12` when hives adjacent, bloom spray, no coordination |
| Coordinated spray is rewarded | `bees.ts#pollinatorNoticeActive` (`:1745-1747`), `beekeeperFallout` (`:1073-1077`) | source-verified | Pass — coordination zeroes the dock |
| Colony health is affected by the spray hazard | `bees.ts:1232` (`beekeeperFallout` on the on-farm hive path), `crop-completion-harvest.ts#harvestBeeHazardFactor` (`:255-282`) | source-verified | Partial — annual crop/insecticide path only; the orchard block has no such consumer |
| Breach can fire on the orchard field | `bees.ts#floweringFieldIds` (`:1095-1110`), `:1748-1757` | source-verified | **Fail** — `floweringFieldIds` is built from annual `cropStand` stages only, and `targetFieldId` is absent for a block contract (Stage 1) |
| Breach docks fruit grade | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (`:1004`, `:1017-1027`), `#perennialBlockFactor` (`:1466-1515`) | source-verified | **Fail** — no spray or pollination term in fruit quality/grade |
| Drift exposure is priced | `apiary-quality.ts#driftExposureForPlacement` (`:866-873`), `observe-views.ts:4356-4371`, `foundation.ts:888` | source-verified | Partial — observable only; no settlement caller |

## Complete trace

- **Public tool / action and schema:** the spray is created by `spray_field` work orders from
  the field-work/scheduler tools (`tool-catalog.md:23`, `:25-30`); the contract side is
  `manage_bees action=offers|accept_contract|cancel_contract` (Stage 1). The agent can also
  read work-window status via `manage_work_windows` (`weather.md:80-82`).
- **Registration and availability predicate:** spray work orders are bound through
  `activate_work_order` (`tool-plumbing.md:49`); harvest/spray windows are gated by
  `WORK_WINDOW_CLOSED` with an enabling tool (`weather.md:82`). No phase lock prevents a
  bloom spray; the contract bloom window is published in days (Stage 1).
- **Handler / engine mutation:** `contractBloomSpray` is called in the apiary Night system at
  `bees.ts:1751`, gated by a field-timed `targetFieldId` (`:1738-1744`). Its result sets
  `bloomSprayBreach` (`:1752-1753`) and `bloomSpray` (`:1754-1757`, additionally requiring
  `floweringFieldIds.has(targetFieldId)`). `beekeeperFallout` then produces a 25% fee dock and
  12-point standing hit (`:1761-1765`), multiplied into `feeFactor` (`:1783-1787`); the
  contract record carries `bloomSpray`/`sprayOrderId` and the `deliveryBasis` string
  (`:1833-1866`).
- **Scheduler / Night caller:** `createApiarySystem` Night pass (`bees.ts:1695+`). Spray orders
  are executed by the scheduler; only `active`/`complete` orders with an applied tick count
  (`apiary-gates.ts:167-171`).
- **Persisted state and invariants:** evidence is read from `state.workOrders` and
  `state.clock` via `clockAtTick` (`apiary-gates.ts:170-176`); the fee result is once-keyed
  (`bees.ts:1912-1949`) and `assertApiaryContracts` recomputes `settlementCents`
  (`invariants-livestock.ts:816-842`).
- **Observation / alert / recovery:** the contract's `deliveryBasis` explicitly reports
  `bloom spray on (orderId)` (`bees.ts:1835`); `get_apiary_quality` surfaces standing and
  drift geometry with `manage_bees` as enabling tool (`observe-views.ts:4362-4371`).
  `manage_work_windows` gives a `WORK_WINDOW_CLOSED` reason; no alert offers to re-time a
  bloom spray for an orchard field because the breach cannot be detected there.
- **Ledger / NAV settlement:** the fee dock reduces the cash leg of the pollination contract
  once (`bees.ts:1800-1809`, `:1912-1949`); standing moves through the apiary/community path;
  NAV reads the resulting cash and colony basis (`scoring.ts:805-808`, `:838-877`).
- **Where the grade should change but does not:** `harvestBlock` computes `qualityFactor =
  perennialBlockFactor(field, clock, seed)` (`perennial-blocks.ts:1004`) and maps it to
  `US No. 1 / US No. 2 / sample` plus a `gradeFactor` (`:1017-1024`). `perennialBlockFactor`
  (`:1466-1515`) discounts juvenile age, a missed prune, over-target crop load, frost injury,
  stand disease, biennial bearing and RNG noise — **no spray or pollination input**.
  `harvestBeeHazardFactor` (`crop-completion-harvest.ts:255-282`) does price an insecticide
  pass at `flowering`, but it takes annual `HarvestSprayRecord[]` and is not called by
  `harvestBlock`. `driftExposureForPlacement` is likewise observation-only.
- **Repeatability / economy:** the fee dock is idempotent under replay (once keys and a
  persisted `bloomSpray` stamp), but an orchard run cannot experience a detectable breach, so
  the grade consequence is untestable in this strategy; runtime not probed.

## Gate classification

| Gate | Status | Note |
| --- | --- | --- |
| Exposed | Pass | Spray work orders + `manage_bees` contract actions are single registered entries |
| Reachable | Pass for annual; **Fail for orchard** | No block field in `floweringFieldIds`, no field-timed contract |
| Executed | Pass for annual fee; **Fail for orchard** | `contractBloomSpray` live at `bees.ts:1751` but unreachable for a block |
| Effective | **Fail** | Fee/standing change on annual fields; fruit grade never changes |
| Observable / recoverable | Partial | Annual delivery basis names the order; block has no breach readout |
| Settled / durable | Pass | Fee once-keyed; invariants recompute settlement |
| Repeatable / economical | **Fail for orchard** | No grade consequence to repeat; runtime not probed |

**Finding owner:** F106-02 (confirmed at current owner `perennial-blocks.ts#harvestBlock` /
`#perennialBlockFactor`); secondary owner F106-04.
