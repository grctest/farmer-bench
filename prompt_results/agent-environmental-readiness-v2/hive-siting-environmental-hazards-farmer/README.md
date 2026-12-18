# Hive-siting environmental hazards — agent-readiness audit (re-audit)

Lens: stock routes, water points, sprayer traffic and sensitive neighbours make some apiary
sites hazardous; siting scores plus drift exposure should decide whether to place or relocate
hives. Persona: a honey-focused beekeeper playing one fixed-seed 365-day season through the
public tool surface (no live model provider).

This is a re-audit after remediation. It is **static**: no test, check chain or season run was
executed. Every claim below is read from the current `src/` checkout or a committed document;
nothing is runtime-probed.

**Verdict: READY-WITH-GAPS.** The hazard settlement is real and consequential once a site is
recorded: stock/water/sprayer siting cuts nectar flow, forage weather and hive value, debits
colony and herd health, and feeds honey grade through colony health. Water-point siting,
placement-dependent drift standoff and hazard clearing on `reposition` are all present in
current code. But the documented placement path still does not close the loop: `manage_bees
place` does not derive `siteKind` from its `site` argument, and the `stock_route`/`water_point`
hazard kinds cannot be reached through the documented `site` enum at all (and never through
`reposition`). The only "hive-siting" profit lens is a one-day honey-lot proxy whose committed
baseline is byte-identical to an unrelated lens, so no evidence shows that careful siting pays
over a year. Drift exposure is also rolled once per phase instead of once per colony-day.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Quality/observation publish hazard and drift scalars, but not `siteKind`, the hazard code or the note; the only pre-placement view is `assess_hive_siting`. |
| 2 | Siting score | [02-siting-score.md](02-siting-score.md) | `assessHiveSiting` is real with five site kinds, but `allowed` is always true and never read, the sprayer code is noticed as a stock hazard, and all magnitudes are uncalibrated constants. |
| 3 | Water and neighbours | [03-water-and-neighbours.md](03-water-and-neighbours.md) | `nearestSensitiveNeighbour` scales hazards; water-point is simultaneously credited as best water access and debited as a hazard; the new water-setback gate is not wired to hives. |
| 4 | Placement and relocation | [04-placement-relocation.md](04-placement-relocation.md) | `place` persists `siteKind` only when the caller passes the separate `siteKind` briefing arg; `reposition` overwrites it with the three-value `site` enum and prices the move at a caller-supplied labour rate. |
| 5 | Drift exposure | [05-drift-exposure.md](05-drift-exposure.md) | Geometry-based drift is live on active spray and varies by placement; the siting drift factor is unused by the roll, and the daily probability is re-rolled each phase. |
| 6 | Honey impact | [06-honey-impact.md](06-honey-impact.md) | The hazard cuts nectar, forage and hive value and lowers grade through health, but the 1.5/day health debit is smaller than the unconditional +1/tick recovery; no loss attribution exists. |
| 7 | Profit | [07-profit.md](07-profit.md) | No 365-day siting lens: the persona lens is a 1-day honey-lot proxy, and the only apiary scenario inspects an empty apiary. |

[findings-and-fixes.md](findings-and-fixes.md) rates each gap and names the exact
file/symbol fix. Previous findings F1–F6: none resolved, all six still present; 15 new
findings were added.

## Evidence labels used in this folder

- **source-verified** — read directly in the current `src/` checkout (or, where stated,
  current `tests/` text without running it).
- **committed-artifact** — stated by a committed document/artifact (a `lat.md` page, the
  prompt's own implementation notes, `docs/reference/scripted-year-baseline.json`).
- **runtime-probed** — an executed command/test in this session. **None were run for this
  re-audit**; the operator capped it at static reads.
- **historical** — a CHANGELOG/lat.md statement about a past change.
