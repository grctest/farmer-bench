# Consequence audit - sunflower (oilseed)

Target: `prompt_results/consequences/crops/07-sunflower/` (overnight re-run batch).
Source prompt: `prompts/consequences/crops/07-sunflower.md`.

## Scope

What follows a neglected, delayed, mistimed, unharvested or mis-stored `sunflower`
stand: out-of-window planting and frost, drought/heat, missing hives, missed
Sclerotinia protectant, bird exposure and shatter, no harvest, damp self-heating
storage, and the pound-based sale/settlement chain. Sclerotinia coupling with
`dry_bean`, header scope and the pound-vs-bushel unit comparison are covered only
as coupling paths.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeated source-wise at `2`, `3`; no runtime probe run) |
| Ruleset | `standard` (single mode; realism physics are the baseline) |
| Opening scenario | default `buildStartingState` - one 40-acre leased field `F-001`, no crop stand, opening NAV from `computeNav` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 for year-boundary claims) |
| Weather seams | `realism_v1` reasoning for pollination and head-rot weather |

## Evidence classes

- **source-verified** - read in current `src/farmbench` source during this audit.
- **committed-artifact** - catalog JSON / lat.md / CHANGELOG statements.
- **runtime-probed** - none. Runtime behaviour was **not re-probed** (no dispatcher
  probe, no test suite, no lint/typecheck/`lat check`, no live provider).
- **historical** - prior `prompt_results/consequences/crops/sunflower/` report,
  used only as a lead and reconciled in `findings-and-fixes.md`.

Every source-derived arithmetic claim below can prove a unit or window gap but
cannot prove a dispatcher path succeeds. Paths are traced through registered
tools and their callers, not executed.

## Overall verdict

**Partially functional.**

The sunflower lifecycle is broadly wired: catalog identity, planting-window and
final-date pricing, frost kill, flowering heat, Sclerotinia pressure and timing
grade, bird-exposure caps, pound-denominated harvest lots, storage shrink and
heating, and specialty settlement all have live callers. The pound convention is
honoured in the main outlets (`sell_spot`, `sell_direct`, neighbour trade,
elevator drying/shrink, combine dockage, Night shrink, `store_grain`, zoned
settlement), so a 2,200 lb/ac lot at 25c/lb is worth pounds x cents and is not
silently converted to 56 lb corn bushels.

It is not fully functional because several pound-unit seams are inconsistent or
missing:

1. `sell_spot` with `scheduleHaul` books a pound lot's pounds as **bushels** in
   the delivery booking and haul work order (30x handling fee, wrong capacity).
2. A failed identity-preserved sunflower lot subtracts a **per-bushel** discount
   from a **per-pound** price, driving the lot to zero payable.
3. The on-farm dryer refuses pound oilseed lots, so damp sunflower can only be
   aerated.
4. A stored sunflower lot consumes 30x its bushel capacity in the harvest
   `BIN_FULL` pre-check.
5. An unharvested sunflower field leaves no carryover marker even though dry bean
   (same Sclerotinia host) does.
6. Sunflower has no crop-bound fungicide-window alert even though harvest
   settles against the dry-bean window, and no harvest-frost gate entry.
7. Oilseed storage risk gates use grain-generic 14-15% moisture rather than the
   catalog 8-10% safe band.

## Separate results

- **Technical support: Partially functional.** The causal paths exist and persist;
  the pound-unit plumbing is inconsistent in the haul/dryer/bin-capacity seams.
- **Economic result: Partially functional.** Ordinary pound sales price
  correctly, but the failed-IP-lot and scheduled-haul paths can lose most or all
  of a lot's value, and damp-lot risk below 14% is under-priced.

## Coverage caveats

- Runtime not re-probed; no seeds were run. Year-boundary assertions are
  source-derived from the clock, history and lot-persistence code.
- Weather-driven magnitudes (frost, head rot, bird exposure) are source-derived
  bands, not observed outcomes.
- Prior sunflower audit is historical; its findings are reconciled in
  `findings-and-fixes.md`.
