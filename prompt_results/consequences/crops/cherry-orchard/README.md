# Consequence audit — cherry orchard block (`cherry`)

Scope: one `cherry` perennial block (`PERENNIAL_PROFILES.cherry`; not a catalog `CROP_IDS` entry), its NAV structure `PERENNIAL-<fieldId>`, care work (prune/thin), harvest and the `FRUIT-<fieldId>-<year>` lot.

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

- Technical support: establishment, NAV structure, paid care, yield factor, skipped-year markers, harvest gating, refusal and paid disposal are implemented. Gaps: no cold-chain/holding seam (instant sale), disease spread only through replant succession, no stand-loss state, `chillHours` unused. The five-year bearing gate is honestly disclosed.
- Economic result: bearing age 5 means no cherry sale inside a 365-day **or 730-day** run. `get_perennial_profiles` reports `noMonetizationPath` and `get_perennial_status` reports `paybackBeyondHorizon` rather than a fake harvest. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Multi-year bearing scenarios are source-derived, not executed.
