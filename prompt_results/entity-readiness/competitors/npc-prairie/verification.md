# Verification

## Fixed audit inputs

| Knob | Value |
|---|---|
| Seed | `npc-prairie-audit-2026` (recorded, not executed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`), year 0 day 1 morning |
| Horizon | 365 days / 1,460 ticks |
| Runtime probe | none authorized, none run |

The seed affects only the ±2% opening jitter. Every finding is structural source
arithmetic independent of the seed.

## Read before forming findings

- Prompt: `prompts/plan-prompt/competitor-03-npc-prairie.md` (whole file).
- Every non-test Markdown file directly under `lat.md/` (59 files), plus
  `README.md` and `CHANGELOG.md`; no `plans/` or `deferred/` source.
- Current source: `engine/competitor-arena.ts`, `runner/competitors.ts`,
  `engine/scoring.ts`, `engine/facade.ts`, `engine/systems.ts`, `engine/tick.ts`,
  `runner/dispatcher.ts`, `tools/registry/advanced-systems.ts`,
  `tools/registry/foundation.ts`, `tools/registry/logistics.ts`,
  `engine/contractor-capacity.ts`, `tools/registry/machinery/hire-contractor.ts`,
  `engine/elevator.ts`, `catalog/competitors.ts`, `catalog/loader.ts`,
  `catalog/schemas.ts`, `catalog/provisional.ts`, `catalog/source-register.ts`,
  `validity/competitors.ts`, `validity/calibration-bands-late.ts`,
  `engine/state/advanced-systems-state.ts`,
  `engine/state/invariants-advanced-systems.ts`, `season/reports.ts`,
  `engine/observe-views.ts`, `engine/state/nav.ts`.
- Catalog data: `catalog/data/competitors/competitors.json`,
  `catalog/data/grain-handling/receiving.json`.
- Committed artifacts: `docs/reference/tools/competitors.json`; competitor tests
  under `tests/` (`enh-competitor-arena-authority`, `contractmarket-fixes-elevator-slots`,
  `workers-neighbour-farmer`, `standing-pricing`, `perennial-provisional`,
  `drivers-scenarios-competitors`).

Earlier audit folders were not consulted for current status; only the prior
report in this folder (superseded) is referenced historically.

## Source-derived results (all `source-verified`)

| Claim | Evidence |
|---|---|
| One catalog row, one arena row, no shadow entity | unique-id parser; `createCompetitorArenaState`; repo-wide `npc-prairie` search = 1 `src` match |
| Opening economics use seed + definition only | `competitorOpeningEconomics(definition, seed)`; no farm argument |
| Prairie opening ranges | NAV 764.4M–795.6M cents, standing 45–55, cash ≈91.7M–95.5M cents |
| Arena ticks once per day, idempotently | `runTick` completed-clock contract; `lastUpdate` guard in `advanceCompetitorArenaState` |
| Same-day booked units are not accumulated | `elevatorSlots` recomputes `bookedUnits` from the catalog |
| NPC total per elevator day | `min(5,000, 6,000) = 5,000`; prairie declares 2,750 |
| Within-window elevator booking | any positive load at 5,000-bu receivers is refused; ≤1,000 at 6,000-bu receivers; ≤3,000 at the 8,000-bu processor; 4,000/2,000 receivers blocked |
| Contractor share | farm = 100/(100+120) = 45.45%; prairie alone 64.52%; without prairie 60.61% |
| Contractor share is not enforced | `bookContractor`/`hire_contractor` never read the arena |
| Basis clearing is not enforced | `clearSharedMarket` only called by `get_competitors` |
| Competitor NAV return | prairie 32 ± 2 bps/day, no negative day possible; ≈3.2× per year at 32 bps |
| Arena NAV adjustment | occupancy 1.0 → −20 bps of NAV, constant; −13 bps without prairie |
| Published vs scored NAV | `navFor`/observation/relative rows use unadjusted `computeNav` |
| Official-board separation | no competitor input in `buildLeaderboard`/`buildSeasonLeaderboard`; only `'official'` rows tagged in production |

## Not checked (and why)

- **No runtime probe.** No dispatcher call, engine tick or fixed-seed trace was
  executed, so tick determinism, the exact `SLOT_FULL` payload, and the actual
  opening jitter for the chosen seed remain unverified at runtime.
- **No tests.** `bun test` and the check chain were forbidden. Committed tests are
  cited as `committed-artifact` expectations only. In particular NF-06's success
  expectation contradicts source arithmetic (NP-11) and may be stale or failing.
- **No model provider.** No prompt, tool call or model behavior was exercised.
- **No persistence or replay probe.** Durable arena state across the year boundary
  is reasoned from the slot-id/day arithmetic and the persisted `FarmState`, not
  replayed.

## Evidence-class limits

- `committed-artifact` rows (catalog JSON, tool reference, tests, reference
  baseline) are dated evidence; the tree is dirty per `git status`, and artifacts
  can predate current source. They are not proof today's runtime behaves the same.
- The reference baseline in `docs/reference/scripted-year-baseline.json` is from
  before the current remediation waves; its NAV is used only as a labelled
  arithmetic illustration, never as proof.
- No claim in this folder is `runtime-probed`.

## Historical IDs

The previous report in this folder used `NP-01…NP-06`: three resolved items
(NAV adjustment live, runner helpers published on the tool path, elevator slots
summing all four rows), one resolved single-owner item, a provisional-magnitude
item (now NP-09) and a no-fixed-seed-proof item (now a verification limit). Those
IDs are historical; the `NP-xx` IDs in `findings-and-fixes.md` are re-minted.

## If a probe is later authorized

A minimal repeatable probe would use seed `npc-prairie-audit-2026`, `realism_v1`,
the `standard` opening and a 365-day horizon: create the run, read
`get_competitors`/`get_shared_market`/`get_elevator_slots`, attempt
`schedule_delivery` at `elevator` for day+1 and day+8 with 100 bu, haul on the
accepted day, and compare `scoreFarmRun`'s NAV with `navFor`. Expected from
source: day+1 refused, day+8 accepted, consistent slot mirror, and a scored NAV
0.2% below the published one. This is a design, not a result.
