# Consequence audit — cover mix (`cover_mix`)

Scope: the `cover_mix` stand (catalog window Sep 1–Oct 5; 750 GDD at base 0 °C / upper 25 °C; 70/16/7 lb/ac rye/crimson clover/oilseed radish; `interseed_allowed: true`), its intercrop seams (`plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `terminate_crop` → `terminate_cover` work order), the following cash stand (38 lb/ac N credit, +2% rotation quality, −0.05 weed pressure, 5,000¢/ac soil-service credit) and the no-buyer design (`base_price: null`, `handling_class: cover_crop`).

This crop is unsellable by design. Its consequence is a failed ecological service, a weed seedbank and a soil legacy that survive the year boundary — never a cash lot.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (default). Repeat seeds `2` and `3` are specified but **not executed** in this audit (no runtime probing authorized). |
| Ruleset | Prompt default label `standard`; engine truth `realism_v1` — `resolveRunConfig` always resolves `rulesetId: 'realism_v1'` [source-verified: `src/farmbench/engine/run-config.ts`]. |
| Opening scenario | Canonical opening (`CANONICAL_OPENING_ID`), seed-varied `a/b/c` not used [source-verified: `src/farmbench/engine/state/opening-scenarios.ts`]. |
| Observability / livestock detail | `full` / `herd` requested (engine default detail is `individual`) [source-verified: `src/farmbench/engine/run-config.ts`]. |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist`. |
| Horizon | 365 days; 730-day horizon for weed-seedbank and year-boundary legacy; `realism_v1` for zone/frost seams. |
| Runtime | **Not re-probed.** No tests, lint, typecheck, `lat check`, full check, dispatcher probe or live provider was run. No probe was authorized. |

## Evidence classes

- **source-verified** — read from the current `src/farmbench/**` source in this session.
- **committed-artifact** — shipped catalog JSON, `lat.md/`, `README.md`, `CHANGELOG.md`.
- **runtime-probed** — none. No scenario was executed.
- **historical** — prior `prompt_results/consequences/crops/cover-mix/` reports, used only as leads and re-checked against source.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Planting, GDD-driven stand growth, grazing, termination, nitrogen banking, weed-seedbank pressure, persistence across the year boundary and the null-price no-sale guards all exist with live callers. But the headline 5,000¢/ac soil-service credit is unreachable on zoned fields (every opening field is zoned), four settlement routes pay different N credits for the same cover act, residue removal has no caller, and there is no seed-set clock or unterminated-cover marker.
- **Economic result: Not functional.** The designed economics are the 5,000¢/ac service credit plus follower-field N/quality/weed effects. On the canonical zoned opening field the service credit never posts, while `plant_intercrop` + `graze_cover_crop` mints herd feed reserve (a NAV inventory bucket at 30¢/kg) from biomass created at planting, repeatable per field and cycle. The dominant cover economy is therefore an unintended grazing mint, not the ecological-service loop.

## Coverage caveats

- No runtime evidence: reachability of each dispatcher path is derived from source (registry → handler → engine mutation), never executed. A source-derived path cannot prove a dispatcher call succeeds.
- Prices, N credits and service credits are catalog inputs (committed artifacts), not realized outcomes.
- The 730-day year-boundary and `realism_v1` zone/frost seams are reasoned from source and the persisted-state shapes; they were not run.
- `lat.md/` was read in full (all non-test top-level files, plus root `README.md` and `CHANGELOG.md`), but the audit is scoped to `cover_mix` and its direct coupling paths; tillage, weed, livestock and finance systems are covered only where they carry a cover consequence.
- Prior reports are historical only; see `findings-and-fixes.md` for the "Resolved since prior audit" reconciliation.
