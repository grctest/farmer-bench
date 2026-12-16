# Burn-threshold farmer — agent-readiness audit

Lens: per-cell burn thresholds match legacy scalars and never mean-dilute partial coverage.
Persona: an AI agent applying fertilizer and spray through work orders and comparing a
half-field high-rate pass with the legacy whole-field result on a fixed-seed run (no live model
provider).

**Verdict: READY-WITH-GAPS.** The scalar and cell paths share one `burnFactorsForSoil` authority, the constants are locked, and per-cell burn does not dilute across unworked cells. The agent cannot see per-cell nutrient/spray/qDay state or the burn receipt, and the zone-detail cell listing labels every field cell as the requested zone.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Cell geometry visible; per-cell values not. |
| 2 | Threshold table | [02-threshold-table.md](02-threshold-table.md) | Table consumed by the dashboard, not by math. |
| 3 | Burn evaluation | [03-burn-evaluation.md](03-burn-evaluation.md) | Per-cell burn, not a field mean. |
| 4 | Partial coverage | [04-partial-coverage.md](04-partial-coverage.md) | Unworked cells stay neutral 1, not diluted down. |
| 5 | Live callers | [05-live-callers.md](05-live-callers.md) | Grid tick and scalar agronomy both call it. |
| 6 | Ruleset gating | [06-ruleset-gating.md](06-ruleset-gating.md) | Grid requires grid ref + zones. |
| 7 | Damage settlement | [07-damage-settlement.md](07-damage-settlement.md) | Burn lowers qDay and field quality. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Burn receipt computed but not agent-visible. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
