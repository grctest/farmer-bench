# Corn header (8-row) — individual-entity readiness audit

Entity: `corn_header_8row` ("Corn header (8-row)"), a combine-mounted 6.1 m harvest header scoped to `corn`, `corn_early`, `sorghum` and `sunflower`. Audit scope is the header end-to-end loop only; combine drivetrain, other headers and unrelated enterprises are out of scope except where the header depends on them.

## Verdicts

- **Overall: Partially functional.** Catalog identity, acquisition with a 7-day delivery queue, crop-scope gating, work-order binding/queueing, graded-lot creation with settings losses, repair, auction/resale settlement, observation, ledger/NAV and invariants are live. Several advertised header behaviors are dead, caller-controlled, or only reported: the one-hour switch, 6.1 m / 8 kph capacity, the 18% soybean mismatch loss, header wear/grounding on the combine path, and storm/cold lay-up damage.
- **Technical support: Partial** — the header is a live fleet entity with real state mutations, but the priced mismatch branch is unreachable through public tools, the header never wears when the combine is the bound machine, and a non-combine mount is not rejected.
- **Economic viability: Not verifiable from source-only.** No dispatcher probe was run (not authorized); no header-specific 365-day profitability is claimed. Published `profit: true` for seed 3 is a committed artifact only.

## Persona / evidence basis (all stages)

| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed** (dispatcher probes not authorized). Committed reference seeds 1–3 (seed 3 profitable, +431,722¢ in `docs/reference/scripted-year-baseline.json`) are `committed-artifact` only and prove nothing about this header. |
| Ruleset | `standard` (default) per `engine/run-config.ts#parseRulesetId`; `realism_v1` differences noted where they matter. |
| Opening scenario | `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`). |
| Horizon | 365 days, four phases, 1460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`). |
| Header opening state | Catalog condition 60 / `resale_value_cents` 700000 (`catalog/data/equipment.json:913-916`); source arithmetic gives persisted `resaleValueCents = 700000 × 60 × 0.6 / 100 = 252000` and `fullConditionValueCents = 420000` (`engine/scenario.ts#STARTING_FLEET_VALUE_FACTOR`, lines 42, 356-364). |
| Evidence labels | `source-verified` (current `src/`), `committed-artifact` (catalog/reference JSON), `historical` (prior audits used only for ID/probe context), `runtime-probed` (none in this audit). |

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Partial — one unambiguous 6.1 m combine header, distinct price fields, real 7-day queue; published 700000¢ resale ≠ persisted 252000¢. |
| 2 Capability and compatibility | `stage-2-capability-compatibility.md` | Partial — four-crop scope enforced; non-combine mount not rejected, switch hour not charged. |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Partial — wet/stone/weather reach yield and trafficability; lodging does not reach header loss. |
| 4 Settings and calibration | `stage-4-settings-calibration.md` | Partial — out-of-window settings cost bushels; published windows not persisted, `combineSettings` has no writer. |
| 5 Operation and capacity | `stage-5-operation-capacity.md` | Partial — orders bind/queue and settle once; header width/speed do not set capacity. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Partial — helpers live, but wear/hazard/grounding only touch the bound machine (the combine), not the header. |
| 7 Repair and parts | `stage-7-repair-parts.md` | Mostly functional — reachable repair with time/cost; repeat claim not rejected; named symbol absent. |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Partial — flood damage/protection live; storm and cold skip headers. |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | Partial — graded lot carries identity/loss/moisture; 18% mismatch loss unreachable, no bin gate at harvest. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Functional — engine-derived prices settle once, NAV counts the header; opening basis misstated. |
| 11 Failure modes and recovery | `stage-11-failure-recovery.md` | Partial — most rejections specific; non-combine, repeat repair and queued-mismatch gaps. |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partial — persistence/invariants hold; economics not verifiable and several header mechanics uncharged. |

## Supporting documents

- `findings-and-fixes.md` — ranked Critical / High / Medium / Low findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — what was checked, evidence classes, explicit non-probes and scope guardrails.

## Scope guardrails observed

No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched. No `bun test`, full check chain, live provider or dispatcher probe was run. Prior audits were consulted only after source findings were formed, and only for ID/probe context.
