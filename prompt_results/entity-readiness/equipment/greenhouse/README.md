# Greenhouse — individual-entity readiness audit

Entity: `greenhouse seam / protected structures` — a field seam on `field.greenhouseClimate` (`greenhouse-climate.ts:90`) plus separate protected-cultivation structures; one `manage_greenhouse` tool (`greenhouse.ts:38`).

## Verdicts

- **Overall: Partially functional.** the protected-cultivation loop is live; two observability/documentation gaps remain.

- **Technical support: Partial — field seam, night advance, disease/IPM, fault/service, energy ledger, protected structures and sale are live; prerequisite observability and dual disease factors remain.**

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
| Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Seam and one registration live; cover prerequisite must be signposted. |
| Capability and compatibility | `stage-2-capability-compatibility.md` | All actions admitted and validated. |
| Best and worst conditions | `stage-3-best-worst-conditions.md` | Disease live; status shows a different factor than settlement. |
| Settings and calibration | `stage-4-settings-calibration.md` | Setpoints, faults and energy ledger live. |
| Operation and capacity | `stage-5-operation-capacity.md` | IPM actions and night advance live. |
| Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Controller faults and service are live. |
| Repair and parts | `stage-7-repair-parts.md` | Structure repair live; cited slice is doc-only. |
| Winter, cold, storm | `stage-8-winter-storm.md` | Winter load and structure exposure live. |
| Crops, livestock, storage | `stage-9-crops-storage.md` | IPM and grade effects live. |
| Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Disposal and seam clearing distinct. |
| Failure modes and recovery | `stage-11-failure-recovery.md` | Specific codes and conservation live. |
| Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; economics not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — what was checked, evidence classes and explicit non-probes.


## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched. No `bun test`, full check chain, live provider or dispatcher probe was run. Prior audits were consulted only after source findings were formed, and only for ID/probe context.
