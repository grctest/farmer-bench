# Stage 5 — Profit

## Scope

Does a fixed-seed rain night show a real bushel loss versus a covered and
promptly binned counterfactual?

## What exists (source-verified)

- `store_grain` (`src/farmbench/tools/registry/storage.ts:2661`) assigns a
  grain/oilseed lot to a bushel-capacity structure. It does not post a
  transport, labour or shrink cost and is allowed in morning/afternoon/evening.
- `manage_storage action=prep_bin` (`storage.ts:830`) sweeps/baits a bin for
  `BIN_PREP_COST_CENTS = 2,500` and stamps a 180-day prep record.
- There is no `cover` / `tarp` / `protect_pile` tool on the surface (probe
  `coverOrVerminTools: []`), so the "covered" counterfactual can only be reached
  by moving the lot into a bin.
- The opening run has one 1,000 bu hopper bin (`grain_bin_hopper`, `scenario.ts`
  `STRUCTURES`).
- `get_storage_status` publishes `nextDaySpoilagePct`, which does not depend on
  the branch (see [01-orientation.md](01-orientation.md)).

## Runtime evidence (`runtime-probed`, seed 1)

Source: `probes/probe-profit.seed1.ts` / `.out`. A 950 bu corn lot (US No. 1,
14.5% moisture) harvested on day 210 is tracked for 14 nights, with the real
market Night pass on every day, and sold at day 224 evening through `sell_spot`.
Rain nights in the window: days 210, 212, 215, 218, 219 (5 of 14).

| Policy | Actions | End bu | Loss | End grade | Sale cash (c) | End NAV (c) |
|---|---|---|---|---|---|---|
| Staged (never binned) | none | 908 | 42 (4.42%) | `feed` | 325,157 | 22,654,300 |
| Promptly binned | `store_grain` day 210 | 936 | 14 (1.47%) | US No. 1 | 375,331 | 22,666,900 |
| Prepped + binned | `prep_bin` + `store_grain` | 950 | 0 (0%) | US No. 1 | 386,631 | 22,670,700 |
| One staged Night, then binned | `store_grain` after Night 1 | 934 | 16 (1.68%) | `feed` | 329,810 | 22,660,000 |

- Difference against the promptly binned policy: staged −50,174c of sale cash;
  prepped +11,300c; one-night-then-binned −45,521c.
- The sale-cash gap is dominated by the grade: the staged lot sells 28 fewer
  bushels (≈13,000c at the spot) but the `feed` grade docks ~25% of the ticket
  (~87,000c), and the one-night lot is already `feed` from a single 0.26% Night.
- Rain has no incremental effect: day 210 (6.2 mm) and day 211 (0 mm) produced
  the same loss on the same lot (see [02-exposure.md](02-exposure.md)).
- A prepped bin at 950 bu loses 0 per Night because `round(950 × 0.001 × 0.6 ×
  1.25) = 1` per night is not applied — the rounding floor drops the loss to
  zero; the 2,500c prep cost is still paid.

## What works

- There is a real, measurable profit consequence for leaving grain staged: the
  bushel loss is genuine and the binned counterfactual is strictly better on
  every metric.
- `store_grain` and `prep_bin` are reachable through the public dispatcher and
  return `OK`; the prepped bin is strictly better than the unprepped bin.
- `computeNav` at the end of the window ranks the policies the same way the
  sale cash does.

## What is broken or missing for an AI agent

1. **No covered counterfactual exists.** The prompt's "covered" comparison is
   only reachable by `store_grain`; there is no tarp/cover state, cost or tool.
   The 1.5 uncovered multiplier cannot be earned back without a bin.
2. **No rain-night premium.** The economics are identical on a rain night and a
   dry night, so the prompt's "fixed-seed rain night" is indistinguishable from
   a dry one; an agent cannot time staging around weather and the weather skill
   has no value for this lens.
3. **The optimal policy is degenerate.** Binning is free and unconstrained by
   phase or labour, so the only correct action is to `store_grain` on the same
   tick as harvest; the "staging decision" collapses to a one-call rule and the
   prep decision is dominated by rounding below ~1,000 bu.
4. **One staged Night is catastrophic.** A single Night before binning locks
   in the `feed` grade and ≈45,500c of sale cash, so an agent that cannot bin
   immediately (bin full, no compatible capacity) has no mitigation (no cover,
   no temporary staging).
5. **Bins are scarce in the opening state.** The opening 1,000 bu hopper bin is
   the only capacity; a 950 bu lot fits, a normal 150-bu/ac × 20-ac field does
   not, so most harvests are staged by construction and there is no readout of
   the shortfall pointing at `store_grain`.

## Evidence class

- `runtime-probed` for the policy table and sale realisation
  (`probes/probe-profit.seed1.out`).
- `source-verified` for `store_grain`, `prep_bin`, opening structures and the
  absence of a cover tool.

## How to fix

- Add the cover/vermin state and its priced action (see F-01) so a covered pile
  is a real third counterfactual; charge a per-pile cost so the choice is not
  free.
- Couple the exposure rate to the Night's weather (`weatherForStateRead`) so
  rain nights cost more and the prompt's rain-vs-dry comparison is observable.
- Publish a staging-shortfall alert when a harvested lot has no compatible free
  bin capacity, with `enablingTool: 'store_grain'` and the shortfall bushels
  (mirroring the existing `storageCapacityWorkOrderBlock`).
- Remove the `round`-to-zero floor by carrying the fractional loss or charging
  on a larger accumulation window so bin prep has a visible, non-zero benefit
  on typical lot sizes.

