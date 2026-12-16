# Consequence audit — grape vineyard block (`grape`)

Scope: one `grape` perennial block (`PERENNIAL_PROFILES.grape`, label **Vineyard**; not a catalog `CROP_IDS` entry), its NAV structure `PERENNIAL-<fieldId>`, care work (prune/thin), harvest and the `FRUIT-<fieldId>-<year>` lot.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for multi-year/bearing/removal claims |
| Realism variant | `realism_v1` where weather seams matter |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: establishment, NAV structure, paid care, yield factor with training-system factors, skipped-year markers, harvest gating, refusal and paid disposal are implemented. Gaps: no cold-chain/holding seam (instant sale), disease spread only through replant succession, no stand-loss state, `chillHours` unused.
- Economic result: bearing age 3 means no grape sale inside a 365-day run; `get_perennial_status` reports `paybackBeyondHorizon`. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Training-system and multi-year scenarios are source-derived, not executed.
