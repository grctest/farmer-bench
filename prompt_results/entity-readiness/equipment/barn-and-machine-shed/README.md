# Barn and machine shed — individual-entity readiness audit

Entity: `barn / machine_shed` — a 2000 sq_ft barn (cond 70, 2500000¢) and 3000 sq_ft machine shed (cond 70, 2000000¢) (`engine/scenario.ts:83-99`).

## Verdicts

- **Overall: Partially functional.** both structures are live assets; two published behaviors are constants/slices rather than dynamic links.

- **Technical support: Partial — identity, storm/flood caps, barn capacity loss, lay-up, repair and sale are live; lay-up protection is stamp-based and doc/anchor drift remains.**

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
| Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Barn and shed resolve as distinct persisted assets. |
| Capability and compatibility | `stage-2-capability-compatibility.md` | Stocking and lay-up live; protection is a stamp, not a live shed check. |
| Best and worst conditions | `stage-3-best-worst-conditions.md` | Damage live; lay-up protection not revalidated against shed condition. |
| Settings and calibration | `stage-4-settings-calibration.md` | Published caps enforced in source math. |
| Operation and capacity | `stage-5-operation-capacity.md` | Head and area constraints live and idempotent. |
| Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Wear and grounding live; protection link is stamp-based. |
| Repair and parts | `stage-7-repair-parts.md` | Repair live; cited slice is doc-only. |
| Winter, cold, storm | `stage-8-winter-storm.md` | Caps live; lay-up protection not tied to shed survival. |
| Crops, livestock, storage | `stage-9-crops-storage.md` | Capacity and lay-up outputs live; protection link remains stamp-based. |
| Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Source-truth sale; catalog anchors are book values. |
| Failure modes and recovery | `stage-11-failure-recovery.md` | Specific codes and conservation live. |
| Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; economics not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — what was checked, evidence classes and explicit non-probes.


## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched. No `bun test`, full check chain, live provider or dispatcher probe was run. Prior audits were consulted only after source findings were formed, and only for ID/probe context.
