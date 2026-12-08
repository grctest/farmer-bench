# Dryland-water-stress farmer — agentic readiness audit

Lens: dry spells creating stage-weighted ET deficits that cut rainfed yield,
with irrigation deliberately excluded as a rescue.

Source prompt: `prompts/environmental-prompts/11-dryland-water-stress-farmer.md`.

## Verdict

**PASS WITH FINDINGS** (original) -> **PASS WITH FINDINGS** (enhanced; no verdict change). The soil-water balance, ET deficit formation and
stage-Ky yield factor are live and wired to harvest. Two **High** gaps remain:
the `irrigated` flag is inert (it only discounts potential ET, never adds
water), and `cropCoefficient` ignores the crop id despite its name.

Enhancement pass: 7 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01: the crop coefficient scales potential ET but not actual ET or soil depletion, biasing the Ky ratio by `1/Kc`). Runtime not re-probed.

## Deliverables

| File | Stage (prompt §3) |
|---|---|
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-water-balance.md](02-water-balance.md) | 2. Water balance |
| [03-deficit-formation.md](03-deficit-formation.md) | 3. Deficit formation |
| [04-stage-weighted-sensitivity.md](04-stage-weighted-sensitivity.md) | 4. Stage-weighted sensitivity |
| [05-rainfed-isolation.md](05-rainfed-isolation.md) | 5. Rainfed-only isolation |
| [06-harvest-settlement.md](06-harvest-settlement.md) | 6. Harvest settlement |
| [07-profit.md](07-profit.md) | 7. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings |
| [verification.md](verification.md) | Static vs dynamic verification |

## Severity tally

Critical 0 · High 2 · Medium 3 · Low 2 (7 findings). After the enhancement pass: High 2 · Medium 4 · Low 2 (NEW-01 added).

## Design docs read

`lat.md/crops.md`, `lat.md/weather.md`, `lat.md/land-water.md`,
`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, plus `lat.md/simulation.md`.
