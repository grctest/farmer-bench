# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the rollup guarantee holds, or is the mechanic cosmetic?

## Observable from source

- `get_grid_status` shows `qDayByZone`, `fieldQDay`, cache scope/version and checksums.
- `get_zones` shows acres-weighted zone scalars and zone shares.
- `get_nav_breakdown` shows the NAV buckets that zone crop values feed.
- `zoneCropValues` applies `qDayByZone` to zone acres, so a seeded change in `qDay` is traceable to a NAV delta.
- `qDayRollup` is deterministic: no RNG, pure arithmetic over the supplied cells.

## What cannot be shown

- That an agent action (fertilize/spray) changes `qDayByZone`: it does not reach the grid rasters.
- That `qDayForCell` matches `closeDayCell` on a given day: no test or caller ties them.
- That a small high-quality zone fails to dominate a large low-quality one: true by the acres weighting, but no published counterfactual was run in this audit.

## Assessment

A fixed-seed year can evidence the rollup arithmetic and its NAV link. It cannot evidence the rollup's sensitivity to agent applications. The weighting guarantee is real; the input variety is limited.

Runtime behavior: **not re-probed**.
