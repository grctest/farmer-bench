# Greenhouse — individual-entity readiness audit (re-run vs current source)

Entity: the `greenhouse` protected-cultivation seam carried on `field.greenhouseClimate` (`state/field-state.ts:57`), managed through `greenhouseToolEntries`, with separate protected-cultivation structures. Re-audited against current `src/` on 2026-11-28; all claims re-derived from source.

## Verdicts
- **Overall: Partially functional.** Climate enable/setpoints, night advance, IPM scouting/beneficials, disease settlement and disposal are live, but enabling requires a protected-structure prerequisite that is not published to the agent, and status still reports a disease factor that differs from the settlement authority.
- **Technical support: Partial** — one provider-visible `manage_greenhouse` tool, persisted seam, nightly progression via `labor-system.ts:698`, weather/degree-hour settlement disease, energy/water and postharvest/direct sale are live. Residual gaps: G2-01 (prerequisite disclosure), G2-02 (two disease factors), G2-03 (repair slice alias), G2-04 (single-tool documentation).
- **Economic viability: Not verifiable from source-only.** No fixed-seed dispatcher probe was authorized.

## Persona / evidence basis (all stages)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed**. Reference seeds are committed artifacts only. |
| Ruleset | `standard` (default); `realism_v1` noted where it changes a path. |
| Opening scenario | `standard`. |
| Horizon | 365 days, 4 phases, 1460 ticks. |
| Evidence labels | `source-verified`, `committed-artifact`, `historical`, `runtime-probed` (**none**). |

## Stage documents
| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Field seam, not asset; prerequisite structure; one tool; disposal seam now present. |
| 2 Capability, compatibility | `stage-2-capability-compatibility.md` | Setpoints/species validated; climate-less field refused (G2-01). |
| 3 Best and worst conditions | `stage-3-best-worst-conditions.md` | Disease factor reduces yield; night advance live; two factors (G2-02). |
| 4 Settings, calibration | `stage-4-settings-calibration.md` | Setpoints persisted and drive night + disease; out-of-range fails safely. |
| 5 Operation and capacity | `stage-5-operation-capacity.md` | Scout/beneficial work orders idempotent; energy/water ledgered. |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Controller fault path removes control and raises disease. |
| 7 Repair, parts | `stage-7-repair-parts.md` | `repair_structure` reachable; slice alias (G2-03). |
| 8 Winter, cold, storm | `stage-8-winter-storm.md` | Cold-night heating load live; storm/flood reach structures. |
| 9 Crops, livestock, storage | `stage-9-crops-storage.md` | IPM/scout/beneficials and graded channels live. |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Structures sell by condition; seam cleared via distinct path (now present). |
| 11 Failure, recovery | `stage-11-failure-recovery.md` | Specific rejections and recovery paths live. |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Persistence holds; profitability not verifiable from source-only. |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with fixes and regression scenarios.
- `verification.md` — checks, evidence classes, non-probes and now-fixed items.

## Scope guardrails observed
No source, test, catalog, config or `lat.md/` file was modified. Sibling folders untouched. No `bun test`, check chain, live provider or dispatcher probe was run. Prior reports consulted only after source findings were formed.
