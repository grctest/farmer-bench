# Consequence audit — cover mix (`cover_mix`)

Scope: the `cover_mix` stand (interseed Sep 1–Oct 5; 750 GDD at 0/25 °C; 70/16/7 lb/ac rye/clover/radish; `interseed_allowed: true`), the intercrop seams (`plant_intercrop`, `terminate_intercrop`, `graze_cover_crop`), the following cash stand (38 lb/ac N credit, +2% quality, −0.05 weed pressure, 5,000¢/ac service credit) and the **no valid buyer outlet** (null base price, unsellable by design).

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for weed-seedbank and year-boundary legacy |
| Realism variant | `realism_v1` for zone/frost seams |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: interseeding, grazing preconditions, termination with N credit and residue, the null-price no-sale guard and the idempotent 5,000¢/ac service credit are implemented with live callers. The seed-set → weed-seedbank escape is **not** implemented as a distinct path (see F1), and an unterminated stand carries no history marker.
- Economic result: the only economics are the service credit plus follower-field effects; the crop is unsellable by design (`base_price: null`, `soil_service_credit_cents_ac: 5000`), and no sale path may mint cash. No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Grazing/termination scenarios are source-derived, not executed.
