# Fuel tank and water system — individual-entity readiness audit

Entity: `fuel_tank / water_system` — a 2000 L tank at cond 80 / 300000¢ and one farmstead water system at cond 70 / 500000¢ (`engine/scenario.ts:109-123`); diesel priced by `machinery.ts#dieselQuoteCentsPerL`.

## Verdicts

- **Overall: Partially functional.** utility loops are live; two prompt-cited symbol locations are stale and one readout is livestock-owned.

- **Technical support: Partial — identity, quote tiers, reserve gating, next-morning delivery, freeze refusal, storm/flood, repair and sale are live; tool-name/symbol-location drift remains.**

- **Economic viability: Not verifiable from source-only.** No fixed-seed dispatcher probe was run; no entity-specific season profitability is claimed.


## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed** (no dispatcher probe authorized). Reference seeds in `docs/reference/` are committed artifacts only. |
| Ruleset | `standard` (default) per `engine/run-config.ts#parseRulesetId`; `realism_v1` noted where it changes a path. |
| Opening scenario | `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`). |
| Horizon | 365 days, 4 phases, 1460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`). |
| Evidence labels | `source-verified` (current `src/`), `committed-artifact` (catalog / reference JSON), `historical` (prior audits, IDs only), `runtime-probed` (**none** in this audit). |

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Tank and water system are distinct persisted assets. |
| Capability and compatibility | `stage-2-capability-compatibility.md` | Fuel authority live; water readout not surfaced as its own action. |
| Best and worst conditions | `stage-3-best-worst-conditions.md` | Prices, delivery and freeze live; cited symbols stale. |
| Settings and calibration | `stage-4-settings-calibration.md` | Published price tiers and reserve enforced by live code. |
| Operation and capacity | `stage-5-operation-capacity.md` | Litres conserved and deliveries dated. |
| Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Failure effects live; cited repair slice is doc-only. |
| Repair and parts | `stage-7-repair-parts.md` | Repair live with repeat guard. |
| Winter, cold, storm | `stage-8-winter-storm.md` | Winter freeze and flood/storm paths live. |
| Crops, livestock, storage | `stage-9-crops-storage.md` | Fuel/water effects reach work and herd; readout stale. |
| Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Sale source-truth; catalog anchors are book values. |
| Failure modes and recovery | `stage-11-failure-recovery.md` | Specific rejections and conservation live. |
| Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; economics not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — what was checked, evidence classes and explicit non-probes.


## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched. No `bun test`, full check chain, live provider or dispatcher probe was run. Prior audits were consulted only after source findings were formed, and only for ID/probe context.
