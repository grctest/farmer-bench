# NPC prairie (competitor entity) — FarmBench individual-entity audit

Audit of the catalog competitor `npc-prairie` (`Prairie Grain Partners`) against
`prompts/plan-prompt/competitor-03-npc-prairie.md`, re-derived from the current
tree on 2026-12-28.

## Verdict

**Partially functional**

- **Technical support — source-verified end-to-end.** The `npc-prairie` row is
  validated, deep-frozen, seeded into the arena at run open, advanced by the
  canonical tick, given a live contractor and elevator contention gate, and
  disclosed beside the farm NAV through `get_competitors`. The three findings
  marked resolved in the prompt's implementation notes (dead farm-NAV lever,
  unwired runner helpers, single-owner/zero occupancy) are verified resolved in
  current source.
- **Economic result — not runtime-probed.** Every number below is
  source-derived arithmetic. No fixed-seed dispatcher probe was executed, so
  the audit does not claim runtime success.
- **Open defects (no High):** the published NAV-return band is never surfaced to
  the public tool surface (Medium), the shared-market basis is an advisory
  projection with no settlement caller (Low), the per-owner elevator share
  denominator is uncapped while the slot occupancy is capped (Low), and
  `navFor`/`scoreFarmRun` disagree on whether opening NAV carries the occupancy
  adjustment (Low).

## Persona and fixed run parameters

- Role: AI agent auditing one narrow FarmBench entity through the public tool
  surface.
- Fixed seed: `npc-prairie-audit-2026-12-28`
- Ruleset: `realism_v1`
- Opening scenario: `standard` (`CANONICAL_OPENING_ID`)
- Horizon: 365 days / 1 crop year (1,460 phase ticks)
- Competitor actor rule: a competitor is a **scripted actor** that must never
  read live farm state or another competitor's private state.

## Evidence classes used

| Class | Meaning |
|---|---|
| `source-verified` | Re-derived from the current `src/` and `lat.md/` tree in this pass. |
| `committed-artifact` | A committed test or document encodes the behavior; not executed in this pass. |
| `runtime-probed` | Observed by executing a fixed-seed dispatcher/dispatcher probe. None in this pass. |
| `historical` | Prior audit finding retained only for continuity. |

## Report contents

- [verification.md](verification.md) — symbol anchors, lat.md anchors, arithmetic re-derivation, probe status
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [stage-01-catalog-identity.md](stage-01-catalog-identity.md)
- [stage-02-seeded-opening.md](stage-02-seeded-opening.md)
- [stage-03-tick-advancement.md](stage-03-tick-advancement.md)
- [stage-04-shared-contention.md](stage-04-shared-contention.md)
- [stage-05-reporting.md](stage-05-reporting.md)

## Stage summary

| # | Stage | Outcome |
|---|---|---|
| 1 | Catalog identity | Partially functional — row + schema + read path verified; published band not exposed |
| 2 | Seeded opening | Functional — pure seed-derived economics, never live farm state |
| 3 | Tick advancement | Functional — canonical tick, one arena day per day, idempotent, bounded |
| 4 | Shared contention | Partially functional — contractor/elevator gates live; shared basis advisory only |
| 5 | Reporting | Partially functional — relative rank disclosed, not on the official board; band not disclosed |

## Method

- Read the design docs first: `lat.md/events-markets.md` (Supply shocks and
  competitors), `lat.md/runner-internals.md` (Scripted dispatch, competitors,
  play, stance), `lat.md/marketing-channels.md` (Elevator and freight),
  `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tools.md`, plus root `README.md` and `CHANGELOG.md`.
- Traced run-open wiring → `createCompetitorSystem` → tick → arena state →
  `shareArenaCapacity` / `clearSharedMarket` → observation → reporting.
- Did not modify `src/`, tests, catalogs, configuration or `lat.md/`.
