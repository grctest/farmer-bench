# Consequence audit — strawberry planting (`strawberry`)

Scope: one `strawberry` perennial block (`PERENNIAL_PROFILES.strawberry`; not a catalog `CROP_IDS` entry; the only one-year-bearing profile), its NAV structure `PERENNIAL-<fieldId>`, care work (prune/thin), harvest and the `FRUIT-<fieldId>-<year>` provisional lot.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for stand-loss/second-season claims |
| Realism variant | `realism_v1` where weather seams matter |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: the one-year bearing gate lets a strawberry block harvest after its establishment day, and the harvested lot carries `provisional: true`, `provisionalConstantId`, `provisionalHaircutPct` (from the source-register tolerance, not a caller) and `provisionalUnhaircutValueCents`; `sellPerennialFruitLot` re-discloses the haircut. Gaps: no stand-loss state, no cold chain, disease spread only through replant succession, `chillHours` unused.
- Economic result: 14,000 lb/ac at 110¢/lb before a 50% provisional haircut (tolerance-derived) plus 600,000¢/ac establishment and care. This is the only perennial that can monetize in the 365-day horizon. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Provisional-haircut and second-season scenarios are source-derived, not executed.
