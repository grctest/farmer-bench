# Grain header (20 ft) — individual-entity readiness audit

Entity: `grain_header_20ft` ("Grain header (20 ft)"), a combine-mounted 6.1 m harvest header scoped to soybean, winter_wheat, oats, barley, canola and dry_bean.

## Verdicts

- **Overall: Partially functional.** Acquisition, catalog identity, wear/breakdown/grounding, repair, auction/resale settlement, observation, ledger/NAV and invariants are live; several advertised header behaviors are dead or caller-controlled.
- **Technical support: Partial** — the header is a live fleet entity with real mutations, but multiple published mechanics (one-hour switch, 6.1 m / 8 kph capacity, 18% mismatch loss, combine-only mount, storm/cold lay-up damage) are not enforced/charged in the live path.
- **Economic viability: Not verifiable from source-only.** No fixed-seed dispatcher probe was run; no header-specific season profitability is claimed. Published 800000¢ opening resale does not match the persisted value (source arithmetic gives 288000¢).

## Persona / evidence basis (all stages)

| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed** (dispatcher probes not authorized). Reference seeds 1–3 are committed artifacts only. |
| Ruleset | `standard` (default) per `engine/run-config.ts#parseRulesetId`; `realism_v1` noted where it changes behavior. |
| Opening scenario | `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` = `'standard'`). |
| Horizon | 365 days, 4 phases, 1460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`). |
| Header opening state | Catalog condition 60 / `resale_value_cents` 800000 (`catalog/data/equipment.json:907-910`); persisted resale 288000 by source arithmetic (`engine/scenario.ts#STARTING_FLEET_VALUE_FACTOR` = 0.6, lines 42, 356-364). |
| Evidence labels | `source-verified` (current `src/`), `committed-artifact` (catalog/reference JSON), `historical` (prior audits, IDs/probes only), `runtime-probed` (none in this audit). |

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Partial — distinct entry & lead-time queue live; published resale mismatch. |
| 2 Capability and compatibility | `stage-2-capability-compatibility.md` | Partial — crop scope live; combine-only mount and switch hours not enforced. |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Partial — wet/stone/grade reach settlement; lodging not header-specific. |
| 4 Settings and calibration | `stage-4-settings-calibration.md` | Partial — loss priced; `COMBINE_SETTING_WINDOWS` not persisted, dual paths. |
| 5 Operation and capacity | `stage-5-operation-capacity.md` | Partial — orders bind/queue; capacity is caller-controlled, switch time uncharged. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Mostly functional — wear/hazard/grounding live; service is hours-only. |
| 7 Repair and parts | `stage-7-repair-parts.md` | Mostly functional — repair reachable; repeat-claim guard missing; named symbol absent. |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Partial — flood damage/protection live; storm and cold skip headers. |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | Partial — lots gated by moisture/bin; 18% mismatch loss unreachable. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Functional — engine-derived prices settle once; opening basis misstated. |
| 11 Failure modes and recovery | `stage-11-failure-recovery.md` | Partial — most rejections specific; non-combine and double-repair gaps. |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partial — persistence/invariants hold; economics not verifiable, switch/lead-time gaps. |

## Supporting documents

- `findings-and-fixes.md` — ranked Critical/High/Medium/Low findings with exact fixes and regression scenarios.
- `verification.md` — what was checked, evidence classes, and explicit non-probes.

## Scope guardrails observed

No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched. No `bun test`, full check chain, live provider, or dispatcher probe was run. Prior audits were consulted only after source findings were formed, and only for ID/probe context.
