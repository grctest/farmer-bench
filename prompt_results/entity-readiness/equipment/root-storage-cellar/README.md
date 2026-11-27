# Root storage cellar — individual-entity readiness audit

Entity: `ROOT-STORAGE-n / ROOT-STORE-n` — a ventilated root store created by `operations#build_root_storage` with cwt/t/short_ton capacity and lot-level storability (`tools/registry/operations.ts:489`, `engine/crop-quality.ts:114-224`).

## Verdicts

- **Overall: Partially functional.** root weight and decay mechanics are live; two advertised surfaces (build domain, timed cure action) differ from the docs.

- **Technical support: Partial — build, cwt accounting, occupancy/overflow, storability decay, grade, failure spoilage, storm/flood, repair and sale are live; build-domain and cure-phase documentation drift remain.**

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
| Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Unique ID and priced build live; build is an operations-domain tool. |
| Capability and compatibility | `stage-2-capability-compatibility.md` | Weight units and root-only gates live. |
| Best and worst conditions | `stage-3-best-worst-conditions.md` | Decay live; cure is lot-day arithmetic, not a timed structure action. |
| Settings and calibration | `stage-4-settings-calibration.md` | Settings validated; timed cure phase not a separate action. |
| Operation and capacity | `stage-5-operation-capacity.md` | Root weight conserved and overfill gated. |
| Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Failure spoilage live; cited repair slice is doc-only. |
| Repair and parts | `stage-7-repair-parts.md` | Repair live with partial-condition honesty. |
| Winter, cold, storm | `stage-8-winter-storm.md` | Storm/flood/frost consequences live. |
| Crops, livestock, storage | `stage-9-crops-storage.md` | Root grade and unit separation live. |
| Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Sale source-truth; cash basis haircut applies. |
| Failure modes and recovery | `stage-11-failure-recovery.md` | Specific codes and conservation live. |
| Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; economics not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — what was checked, evidence classes and explicit non-probes.


## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched. No `bun test`, full check chain, live provider or dispatcher probe was run. Prior audits were consulted only after source findings were formed, and only for ID/probe context.
