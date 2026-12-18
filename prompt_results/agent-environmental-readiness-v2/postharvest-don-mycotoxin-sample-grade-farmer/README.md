# Postharvest DON mycotoxin sample grade — agent-readiness audit

**Lens.** Field Fusarium risk plus warm-wet holding composes a mycotoxin index that forces a
grain lot to `sample` grade at every sale outlet. Mycotoxin prompts that only cover spray
interval are out of scope here.

**Persona.** An AI agent playing one fixed-seed 365-day season (`--seed 1`) through the public
tool surface of a mycotoxin-susceptible grain enterprise, with no live model provider.

**Method / constraints.** Source-verified audit of the current checkout. Design intent was read
from the non-test `lat.md` docs (especially `crops.md#Yield and harvest`,
`precision-agronomy.md#Pest pressure`, `marketing-channels.md#Elevator and freight`,
`weather.md#Daily weather`, `crop-operations.md`, `scoring.md`, `tools.md`, `tool-catalog.md`)
plus root `README.md`. No tests were run. The fixed-seed dispatcher probe was **skipped**: runtime
behaviour was not re-probed; all findings rest on static file/symbol evidence (with the one
committed-artifact check noted below). The prior report in this folder was treated only as a
historical lead and re-derived from source.

**Verdict: READY-WITH-GAPS.** The advisory-only seam is resolved: field DON composes into the
index, the sample-grade gate runs at every outlet, and the dockage reaches cash once through the
canonical grade table. Two orientation readouts still price the preview index at a hardcoded
25 °C with no catalog profile, and the cool-dry-bin counterfactual is not published.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Moisture, temp, wet-hours and DON are exposed; two sales previews use a wrong temperature. |
| 2 | Field risk | [02-field-risk.md](02-field-risk.md) | Head-blight timing persists onto barley/wheat lots; corn has no field-DON stamp. |
| 3 | Storage composition | [03-storage-composition.md](03-storage-composition.md) | Bounded 0–100 index composes moisture × bin temp × hours × DON × catalog profile. |
| 4 | Grade gate | [04-grade-gate.md](04-grade-gate.md) | ≥50 forces `sample` at spot, elevator, direct and limit-order outlets. |
| 5 | Profit | [05-profit.md](05-profit.md) | Dockage posts once via grade cap; no paired warm-wet vs cool-dry lens. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| High | 1 | F1 (sales-preview index uses hardcoded temperature + no catalog profile) |
| Medium | 2 | F2 (no paired cool-dry-bin counterfactual), F3 (field DON not stamped for corn) |
| Low | 2 | F4 (hard step at threshold), F5 (uncalibrated/unregistered mycotoxin constants) |

## Resolved since prior audit

The prior audit's headline suspicion (an index displayed but never gating a sale) is **resolved**:
`effectiveGradeForLot` (`src/farmbench/engine/drying.ts`) gates at every grain outlet, and
`donAdjustedMycotoxinRisk` (`src/farmbench/engine/crop-quality.ts`) is invoked inside
`mycotoxinRiskIndex` so field DON composes into the index. The prior "20 °C" caveat is still
present in two readouts, but the constant in this checkout is `PROVISIONAL_GRAIN_TEMPERATURE_C =
25` (`market-system.ts:1001`) and `lotBinTemperatureC` falls back to 20 (`food-safety.ts:332`);
the substantive mismatch (hardcoded/no-profile preview vs profile-aware gate) remains — see F1.
The prior F5 (mixed-zone bins keep only a summary DON) was **not reproduced**: zoned harvest mints
one lot per zone with its own `donRiskPct` (`crop-zone-commit.ts:1108`, `:1227`).

## Evidence labels

- **source-verified** — read directly in this checkout.
- **committed-artifact** — committed registry/baseline read only (no runtime re-probe).
- **not-re-probed** — runtime fixed-seed probe skipped by operator constraint.
