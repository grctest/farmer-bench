# Audit 16 — The test-weight-protein farmer

Persona: fixed-seed (`--seed 1`) 365-day quality-focused grain agent. It manages nitrogen toward a protein target, reads test weight and protein at harvest, and verifies both bands change price. Scope: test-weight/protein-to-price transmission only.

**Verdict: quality bands are LIVE, but protein reaches grade through a malting override rather than `harvestGrade`.** Nitrogen-derived protein is stored on the lot and changes grade and value; test weight is a direct `harvestGrade` input. Observation exposes both, but there is no schedule tool and `get_market_offers` remains unhaircut.

Design baseline: `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/enterprise-economics.md`, `lat.md/nutrient-herd-detail.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Yield and protein setup](stage-2-yield-and-protein-setup.md) · [Stage 3 — Nitrogen to protein](stage-3-nitrogen-to-protein.md) · [Stage 4 — Grade formation](stage-4-grade-formation.md)
- [Stage 5 — Malting band](stage-5-malting-band.md) · [Stage 6 — Public sale](stage-6-public-sale.md) · [Stage 7 — Band discrimination](stage-7-band-discrimination.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings
| ID | Severity | Summary |
|---|---|---|
| F16-01 | High | `harvestGrade` ignores protein; malting override is the only protein-to-grade path. |
| F16-02 | Medium | `yieldPotential` is yield-only; quality is a separate multiplier applied later. |
| F16-03 | Medium | No public quality-price schedule and `get_market_offers` is unhaircut. |
| F16-04 | Low | Missing protein spec silently falls back to feed (0.7) rather than failing. |

