# Storm tile blowout — agent-readiness audit (re-audit)

Lens: storm-driven tile blowouts and erosion; keeping drainage capacity intact when wind and
heavy rain hit. Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The Night storm→blowout→capacity-loss→repair loop is live and
reachable, and sediment debits soil and yield. But the waterway/wet-spot half of the drainage
record is unreachable (both fractions are pinned at 0), the waterway sediment term is divided
by 365, blowout odds are a per-night roll rather than a per-storm one, and the profit lane
still prices soil fertility instead of a repair decision.

This is a re-audit after remediation. The previous report's findings were re-checked one by
one against current `src/`: F4 and F6 are resolved; F1, F2, F3 and F5 remain open (F2 only as
a latent guard); twelve new findings were added. **No runtime probe was run** in this pass
(static audit only).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Drainage status/risk expose condition, capacity, waterway and sediment — but the status list is empty until tile exists. |
| 2 | Storm signal | [02-storm-signal.md](02-storm-signal.md) | Storm intensity now comes from real rain/wind; the nightly roll and the three readouts still disagree. |
| 3 | Blowout | [03-blowout.md](03-blowout.md) | `applyTileBlowout` cuts tile to 15% capacity and the waterway to 70%; no cooldown. |
| 4 | Repair | [04-repair.md](04-repair.md) | `repair_tile` restores tile ≥0.9 at 8% install cost, never the waterway, and bypasses machine/labour. |
| 5 | Nightly wiring | [05-nightly-wiring.md](05-nightly-wiring.md) | Once per Night on the weather stream; order queued, no re-queue after cancellation. |
| 6 | Sediment | [06-sediment.md](06-sediment.md) | Conveyance-aware loss feeds a real soil debit, but is divided by 365 and the waterway is inert. |
| 7 | Profit | [07-profit.md](07-profit.md) | No repair-vs-neglect lens; the named lens is a soil-fertility proxy. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact
fixes.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; this was a static re-audit with no test, check chain
or season run); **historical** = CHANGELOG/lat.md past change.

## Report scope

- Prompt: `prompts/environmental-prompts/49-storm-tile-blowout-farmer.md`.
- Design docs consulted: `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/crops.md`,
  `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`,
  `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/architecture.md` and the root
  `README.md`.
- Code read: `engine/tile-drainage.ts`, `engine/agronomy-field-weather.ts`,
  `engine/agronomy.ts`, `engine/soil.ts`, `engine/automation.ts`, `engine/crop-interventions.ts`,
  `engine/observe-alerts.ts`, `engine/observe-views.ts`, `tools/registry/infrastructure.ts`,
  `tools/registry/observability.ts`, `tools/registry/field-work.ts`,
  `tools/registry/water-operations.ts`, `runner/lifecycle-drivers-environmental.ts`,
  `engine/tick.ts`, `engine/scoring.ts` and the equipment catalog.
