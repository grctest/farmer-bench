# Stage 8 — Evidence and settlement

**Question (prompt §3.8):** does a fixed-seed 365-day year produce observable evidence that
the rollup guarantee holds, or is the mechanic cosmetic?

**Docs consulted:** `lat.md/scoring.md#Season orchestration` / `#NAV and counterfactual
evidence` (paired careful-vs-control evidence, committed artifacts); `lat.md/simulation.md#Phase
clock` / `#Farm state and invariants` (1,460 ticks, night close invariants);
`lat.md/validity-evidence.md` / `lat.md/validity.md` (exploit/counterfactual evidence);
`lat.md/spatial-realism.md#Parallel determinism and caching` (checksums prove parity).

## Probe status (explicit)

> **Runtime behavior was not re-probed.** Per operator constraint no tests or test commands
> were run and the fixed-seed dispatcher probe requested in the prompt was skipped. All
> conclusions below are **source-verified**: file/symbol pairs with live-caller chains. A
> committed e2e spec for this same prompt
> (`ux_playwright/specs/extra-prompts/spatial/05-zone-rollup-farmer.e2e.ts`, historical lead)
> describes the intended observable criteria but was not executed.

## What the static evidence supports (source-verified)

- **The guarantee is mechanically live through a full year.** `lat.md/simulation.md` fixes
  365 days × 4 phases = 1,460 ticks; the grid tick runs at the tail of every agronomy tick
  (`agronomy.ts:2259-2265`) and closes `q_day` only at Night (`grid-tick.ts:1692-1740`). The
  closed means land in canonical state (`grid-tick.ts:1733-1740`) and scoring reads them
  (`zone-nav.ts:50 → scoring.ts:1469`). So the mechanic is not cosmetic on the growing-crop
  NAV path.
- **Determinism evidence exists for the grid bytes.** `grid-tick.ts#gridLiveChecksum:295-311`
  hashes live rasters/accumulators/`qDay`; `grid-tick.ts#shardParityNoticeForEntry:1517-1559`
  emits a night notice comparing sync vs sharded 6-dp checksums; phase snapshots carry a
  required `checksumV2` (`spatial-realism.md#Grid snapshots`). These prove raster/close
  parity, not that a zone change moved NAV.
- **There is a committed counterexample ledger style** for other lenses
  (`scoring.md#NAV and counterfactual evidence`, 120 paired lenses on seed 3), but no
  committed paired counterfactual changes one zone's quality and checks weighted NAV delta.
  `authority-map.ts:71-78` records `zoneCropValues` as a settlement authority (grep-verified),
  which is the closest static evidence to "rollup is priced".

## What is missing for observable evidence

- **No tool-driven rollup-change probe.** There is no tool to set/perturb one zone's quality,
  no `dry_run` preview of the resulting field-quality/NAV delta, and no receipt tying the
  before/after values. The e2e spec for this prompt explicitly marks such checks as
  `test.fail` gaps (e.g. `:94-103`, `:147-158`, `:201-210`, historical lead).
- **No rollup evidence card/verdict.** `get_grid_status` publishes raw numbers
  (`fieldQDay`, `qDayByZone`, cache version) but no pass/fail/unavailable verdict that the
  guarantee held; `get_nav_breakdown` zone lines omit the quality factor, so no comparison
  can be made from tool outputs.
- **Settlement does not consume the rollup at harvest.** `settleZonedHarvest`
  (`crop-zone-commit.ts:307-366`) never reads `state.gridQuality`; the quality-derived
  growing mark is not carried to the harvested lot. A 365-day run therefore cannot show
  the rollup changing realised cash, only the standing mark.
- **Cache telemetry cannot certify weighting.** `get_grid_status` exposes cache
  `version`/`bumps` (`grid.ts:122-126`), but `cachedFieldRollup` has no caller and the Night
  close does not bump the cache (`grid-tick.ts:1853-1857`); a cache-hit verdict would not
  prove the field mean was recomputed.

## How to fix

1. Add a deterministic, tool-driven counterfactual for this lens: a `dry_run` zone-quality
   perturbation on a fixed seed that reports `qDayByZone`, the acres-weighted `fieldQDay`
   before/after, and the `zoneCropValues`/NAV delta from the same helpers; seal it in the
   reference-year artifact alongside the existing 120 lenses.
2. Publish a "Rollup evidence" verdict (pass/fail/unavailable) from a tool that compares
   `Σ(zoneMean × acres)/Σacres` against the committed `gridQuality.qDay`, with the close day
   and checksum.
3. Carry the zone quality factor into `settleZonedHarvest` so the paired comparison can be
   extended from growing NAV to realised sale value.
4. Bump the rollup cache after the Night `qDay` write (or stop calling it a quality cache).

**Evidence:** source-verified chains in this document; fixed-seed dispatcher probe skipped as
instructed; e2e spec and prior report treated as historical leads only.
