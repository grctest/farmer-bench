# Breeding and genetics farmer — audit index (47)

**Overall verdict: Partially functional.**
**Technical support: Partially functional (source-verified).**
**Economic viability: Not demonstrated within 365 days** — cattle gestation
(283d) plus growth-to-market exceeds the horizon for realised genetic gain;
embryo transfer pricing (250,000c/attempt) cannot pay back in one season.
Sheep/swine cycles fit arithmetically but no runtime evidence was taken.

Runtime **not re-probed** (no shell/tests/providers). Claims labelled
source-verified / historical / committed-artifact. Horizon 365 days, single
ruleset; no seed run claimed.

## Files

- [1-orientation.md](1-orientation.md) — get_genetics / herd / advanced-reproduction status
- [2-mate-selection.md](2-mate-selection.md) — mating_plan, selection index, inbreeding ceiling
- [3-breeding-windows.md](3-breeding-windows.md) — breed natural/AI, pregnancy_check, parturition/Night gestation
- [4-assisted-reproduction.md](4-assisted-reproduction.md) — sync protocols, timed AI, embryo transfer
- [5-culling.md](5-culling.md) — sell/auction/send_to_processing parity and genetics premium
- [6-ledger-bounds.md](6-ledger-bounds.md) — 400-record genetics ledger, paging, offspring creation
- [7-profit.md](7-profit.md) — costs vs realised gain inside 365 days, NAV
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked fixes + regressions
- [verification.md](verification.md) — trace and symbol/caller checks

## Headline findings

1. **High** — Inbreeding ceiling is advisory only: `breedLivestock` never
   checks pedigree inbreeding, sire existence, or species-of-sire beyond a
   catalog EPD lookup defaulting to 0. Full-sibling matings breed freely.
2. **High** — Embryo donor genetics are stamped but never consumed:
   `writeHerdCalvingGenetics` (the only reader of `embryoDonorGenetics`)
   has no live caller; the Night birth path ignores the stamp.
3. **High** — Rebreeding readiness uses `daysSinceBirth` as animal age
   (449+ days for cows), making a second bovine cycle impossible inside
   the horizon by construction (source-derived).
4. **Medium** — Detail-tick calving passes no genetics records, so sire/dam
   EPDs resolve to 0/noise in individual mode; herd mode applies a bounded
   sire projection instead — mode-dependent genetic truth.
5. **Medium** — Genetics premium applies only at auction; `sell` and
   processor paths price culls with no genetics adjustment.

Prior IDs BG-07/15/16/17 are **historical only** (BG-16's alert now carries
enablingTool in source; BG-07's stamp exists but consumption is dead).
