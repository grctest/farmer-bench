# Grain bin and silo — individual-entity readiness audit

Entity: `grain_bin_hopper / grain_bin / silo` — a 1000 bu hopper bin at condition 70 / 800000¢ plus distinct `grain_bin` and `silo` infrastructure assets with day 160/210 inspections (`engine/scenario.ts:83-147`).

## Verdicts

- **Overall: Partially functional.** most storage mechanics are live; a few published constants are provisional and the cited repair symbol is a slice.

- **Technical support: Partial — capacity, prep multipliers, wet clocks, mixing/heating/shrink, failed-structure spoilage, bin-entry safety, grade decay, storm/flood/repair and sale are live; a provisional heating notice assumption and doc/anchor drift remain.**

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
| Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Distinct bin/silo identities and persisted capacity/condition/resale. |
| Capability and compatibility | `stage-2-capability-compatibility.md` | Capacity, scope and physical-entry gates live. |
| Best and worst conditions | `stage-3-best-worst-conditions.md` | Condition model live; heating notice uses a provisional temperature. |
| Settings and calibration | `stage-4-settings-calibration.md` | Prep cost, freshness and multipliers live. |
| Operation and capacity | `stage-5-operation-capacity.md` | Fill/hold/shrink/mixing conserve bushels. |
| Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Failure spoilage live; cited repair slice is doc-only. |
| Repair and parts | `stage-7-repair-parts.md` | Repair honest about partial condition; cited symbol is a slice. |
| Winter, cold, storm | `stage-8-winter-storm.md` | Storm/flood damage and protection live with published caps. |
| Crops, livestock, storage | `stage-9-crops-storage.md` | Grade and sample-grade gates live; heating notice provisional. |
| Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Sale source-truth; cash basis differs from catalog anchor. |
| Failure modes and recovery | `stage-11-failure-recovery.md` | Specific rejection codes and conservation live. |
| Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; economics not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — what was checked, evidence classes and explicit non-probes.


## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched. No `bun test`, full check chain, live provider or dispatcher probe was run. Prior audits were consulted only after source findings were formed, and only for ID/probe context.
