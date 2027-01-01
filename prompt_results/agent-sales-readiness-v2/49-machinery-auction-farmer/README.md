# Prompt: The machinery-auction farmer

Audit of `prompts/sales-prompts/49-machinery-auction-farmer.md` — hammer from book,
condition, hours, age and seeded noise; reserve failure and relist cost — re-derived
from the current tree on 2026-12-29 with fixed-seed (`--seed 1`) dispatcher probes.

## Verdict after implementation (2026-12-31)

**All findings enforced and verified.** Every defect flagged in the original
audit is implemented at the root cause and covered by fixed-seed probe and
regression tests:

- `get_observation` now surfaces live machine auction listings in a floor slice
  (`sales.machineAuctions`), with reserve, hammer estimate, capped-by-authority
  flag and enabling tool — even when the budgeted `sales.auctions` block is
  pruned.
- The observation hammer estimate and settlement share one authority
  (`machineryAuctionQuoteFor`), so displayed and settled gross agree and quote
  responses expose `wearPct`, `agingPct` and `authorityCeilingCents`.
- Opening-fleet disposals post an `equipment` credit / disposal loss against the
  machine's own basis; the whole proceeds are no longer booked as gain.
- Undelivered machines are refused with `MACHINE_NOT_DELIVERED` on list, settle
  and relist until their `availableDay`.
- Opening-fleet machines carry acquisition stamps (a prior-year offset of the
  hours proxy), and the hammer uses the same `machineAgeYearsAt` authority as
  resale/NAV, so calendar age is live.
- A relist bumps `relistCount` in the listing and folds it into the
  `machinery.auction` RNG coordinate, so a same-day relist is a fresh hammer
  draw.
- The four auction tools publish narrow closed input schemas; caller price
  labels are accepted and echoed in `ignoredArgs`, never priced.
- `sales.machineAuctions.relistCostCents` tracks the listing state instead of a
  constant; `get_machinery_status` carries a live `auction` block.

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the
per-finding status, files/symbols, and test/probe evidence, and
[verification.md](verification.md) for the exact commands and results. No open
blockers remain.

The original audit below is retained unchanged as the pre-fix evidence.

## Verdict

**Works with high-severity defects.** The auction value flow is real and reachable:
`list_machine_auction` → `settle_machine_auction` → `relist_machine_auction` are
registered, phase-open and dispatchable; the hammer is engine-derived (never a
caller price); a failed reserve blocks settlement; the 7,500c failed-sale fee is
charged exactly once; a sale posts cash, removes the machine, and moves the scored
`machinery` NAV bucket. The suspected dead seam is **refuted** — every one of
`auctionRealisedGrossCents`, `auctionMeetsReserve`, `auctionSettlement` and
`AUCTION_RELIST_COST_CENTS` has a live caller on the settlement path.

What fails is the agent-facing side and part of the accounting:

- **Orientation is broken.** `get_observation` never surfaces a machine auction
  listing. The `sales.auctions` slice is pruned by the 900-character
  `SALES_SLICE_CHAR_BUDGET`; after listing `planter_8row` the observation returned
  no `auctions` key and only `machineListingsDropped: 1`.
- **The observation hammer estimate disagrees with settlement.** The slice builds
  from `auctionHammerWithReserve` (uncapped) rather than the settlement authority
  `machineryAuctionQuoteFor` (capped at persisted resale × 1.1). Seed-1
  `grain_truck_25t`: estimate 626,538c vs settled 181,500c (3.45×).
- **Opening-fleet accounting is wrong.** Opening machines carry no `equipment`
  ledger balance, so `machineBookValueCents` caps their book at 0 and the entire
  698,605c net proceeds of the `planter_8row` sale is booked as `other_income`
  gain with no `equipment` credit (same defect class as prompt 48).
- **Undelivered machines can be auctioned.** An ordered `subsoiler` (`M-1`,
  `availableDay: 8`) listed successfully on day 1 and sold.
- **Opening-fleet age never moves the hammer.** No opening machine carries
  `acquisitionYearIndex`/`acquisitionDay`, so `machineAgeYearsAt` falls back to the
  hours proxy (which is then replaced by a neutral 0 in the hammer), leaving the
  age input inert for the whole starting fleet.

## Evidence summary

| Stage | Check | Result | Class |
|---|---|---|---|
| 1 | `get_observation` surfaces auction lots before/after listing | **Fail** — slice pruned, `machineListingsDropped: 1` | runtime-probed (seed 1) |
| 1 | `get_auction_quote` pre-listing estimate + enabling tool | Pass | runtime-probed (seed 1) |
| 2 | Book, condition, hours, seeded noise move hammer | Pass | runtime-probed (seed 1) |
| 2 | Age moves hammer | Pass only with acquisition stamp; opening fleet has none | runtime-probed (seed 1) |
| 3 | Failed reserve blocks settlement (`auctionMeetsReserve`) | Pass — `sold: false`, `reserveMet: false` | runtime-probed (seed 1) |
| 4 | Sale posts cash, removes machine, moves NAV | Pass — +698,605c cash, machine gone, NAV −51,395c | runtime-probed (seed 1) |
| 4 | Disposal gain/loss books against asset book value | **Fail on opening fleet** (book 0, gain = proceeds); pass on purchased kit | runtime-probed (seed 1) |
| 5 | `AUCTION_RELIST_COST_CENTS` charged on failed reserve, once | Pass — −7,500c once; relist charges 0 | runtime-probed (seed 1) |
| 5 | `relist_machine_auction` reachable | Pass | runtime-probed (seed 1) |
| 6 | `auctionToolEntries` dispatchable; caller price rejected | Pass — engine gross used, `priceCents` echoed in `ignoredArgs` | runtime-probed (seed 1) |
| 6 | `MACHINE_IN_USE` blocks bound work order / herd | Pass (work order probed; herd source-verified) | runtime-probed + source-verified |
| 7 | Same seed reproduces quote and hammer | Pass — 735,675c both runs | runtime-probed (seed 1) |
| 8 | Value lands in cash / ledger / NAV | Pass; direct ledger and NAV mutation, no nightly pass | runtime-probed (seed 1) |
| 8 | Full 365-day fixed-seed season | **not evidenced** — probes capped at day 2 | gap |

## Report contents

- [verification.md](verification.md) — anchors, live-caller chains, probe inventory
- `probes/` — `probe-auction-loop.seed1.ts` and `probe-auction-edge.seed1.ts` with `.out` captures

- [stage-1-orientation.md](stage-1-orientation.md) — `buildObservation`, sales slice and pre-listing estimates
- [stage-2-hammer-inputs.md](stage-2-hammer-inputs.md) — `auctionRealisedGrossCents` inputs and caps
- [stage-3-reserve-gate.md](stage-3-reserve-gate.md) — `auctionMeetsReserve` gate
- [stage-4-settlement.md](stage-4-settlement.md) — `auctionSettlement`, ledger, removal and NAV
- [stage-5-relist-cost.md](stage-5-relist-cost.md) — `AUCTION_RELIST_COST_CENTS` and the relist tool
- [stage-6-auction-tools.md](stage-6-auction-tools.md) — `auctionToolEntries`, dispatcher, caller-price rejection, guards
- [stage-7-determinism.md](stage-7-determinism.md) — seeded noise reproducibility
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) — cash/NAV/standing and season gap
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Method

- Read `README.md` and the non-test `lat.md` docs (`machinery-labor.md`,
  `events-markets.md`, `scoring.md`, plus targeted `tool-catalog.md`/`tool-plumbing.md`
  anchors) before tracing code.
- Traced every prompt-named symbol to a live caller in `src/`.
- Ran fixed-seed `--seed 1` dispatcher probes through `createRun`/`createSession`/
  `invokeTool` (no model provider, no 365-day loop; clock advanced to day 2).

