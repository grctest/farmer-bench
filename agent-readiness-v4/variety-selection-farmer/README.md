# Variety-selection farmer — agentic readiness audit (v4)

A fresh current-state audit of whether a seed-variety matcher can rank varieties against field stress and market destination, order matched seed with refuge compliance, and plant the right genetics on the right acres through a 365-day dispatcher season. v4 re-derives every v3 finding against current source.

## Scope

- In scope: field/soil orientation, ranking, ordering with refuge/shocks/caps, planting, stewardship, soil interaction, fixed-seed profit (`prompts/56-variety-selection-farmer.md` §3).
- Out of scope: planting timing, fertility, pest control, marketing for their own sake, home life and succession (§5).

## Method

1. Read `prompts/56-variety-selection-farmer.md` in full; read the v3 folder fully; consulted v1/v2 for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. v1/v2/v3 fixes were consulted and re-verified against current source. Every v3 finding was re-opened in `src/`; all citations below were checked against current files.
3. Runtime limit: no new fixed-seed dispatcher probe was run ("source-verified, runtime not re-probed").

## Fresh bottom line

**Three v3 findings are now fixed, one is PARTIAL, eight remain open; no NEW or REGRESSED defect was found.** V-01 (High) is FIXED: `get_field_status` now publishes `soilClass`, `stoneLoad` and `compaction` (`tools/registry/observability.ts:187,192-193`). V-05 (High) is FIXED: `resolveVarietyTraits` checks the catalog SKUs first and maps `maturity_offset_days`/`disease_resistance_pct`/`yield_potential_pct` onto settlement traits (`engine/crop-completion.ts:251-289`), used at `:519`, so catalog varieties are no longer inert at settlement. V-09 is FIXED: `LICENSE_REQUIRED` now names `relicense_seed` as an enabling tool (`tools/registry-work-order-planting.ts:562-567`). V-12 is PARTIAL (published flags verified bidirectionally, 2/3 profitable, seed 1 unprofitable).

**Still open:** ranking inputs `remainingGdd`/`frostRisk` are still undiscoverable (V-03), the engine/catalog vocabularies remain split with `rankCatalogVarieties` still dead code (V-04), refuge shortfall is still notice-only (V-06), seed stock cap is non-binding (V-07), seeding rate is unpublished (V-08), stress history is thin (V-02), and lime/stone mechanics remain advisory or off-phase (V-10/V-11). No NEW or REGRESSED defect was found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| V-01 | High | FIXED | Field status now publishes soil class, stone load, compaction. |
| V-02 | Medium | still-open | No per-field stress history in field status/observation. |
| V-03 | High | still-open | Ranking inputs `remainingGdd`/`frostRisk` still undiscoverable. |
| V-04 | High | still-open | Two variety vocabularies; catalog ranker still dead code. |
| V-05 | High | FIXED | Catalog SKU traits now resolve at settlement. |
| V-06 | High | still-open | Refuge shortfall still notice-only. |
| V-07 | Medium | still-open | Seed stock cap non-binding. |
| V-08 | Medium | still-open | Seeding rate not published; under-seeding settles near-zero. |
| V-09 | Low | FIXED | `LICENSE_REQUIRED` names `relicense_seed`. |
| V-10 | Medium | still-open | Lime staleness advisory-only. |
| V-11 | Medium | still-open | Stone damage is harvest-time/root-crop-only; stone load visible now. |
| V-12 | Critical | PARTIAL | Published flags verified bidirectionally; 2/3 profitable, seed 1 unprofitable, no variety-match band. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Field status, soil class, stress history |
| [stage-2-ranking.md](stage-2-ranking.md) | Ranking tool, engine/catalog split |
| [stage-3-ordering.md](stage-3-ordering.md) | SKUs, deposits, refuge, shocks, caps |
| [stage-4-planting.md](stage-4-planting.md) | Work-order validation and settlement |
| [stage-5-stewardship.md](stage-5-stewardship.md) | Refuge, cleanout, saved-trait blocks, recovery |
| [stage-6-soil-interaction.md](stage-6-soil-interaction.md) | Class multipliers, lime, compaction, stone |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed payoff of matched varieties |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes |

## Severity legend

- **Critical** — profitable season impossible regardless of play.
- **High** — silently zeroes yield or hides the core decision input.
- **Medium** — degraded information or advisory-only mechanic.
- **Low** — discoverability gap.
- Status: **FIXED** verified closed; **PARTIAL** sub-item closed but headline goal unmet; **still-open** re-confirmed present; **NEW**/**REGRESSED** none here.
