# NPC competitor `npc-orchard` - entity readiness audit

- Prompt: `prompts/plan-prompt/competitor-02-npc-orchard.md`
- Entity: catalog competitor `npc-orchard` ("Orchard Ridge", 180 ac, starting NAV 165,000,000c, crew 2, 3 machines, 20% contractor capacity, balanced, crops pumpkin/corn_early, estimate/low provenance) in `src/farmbench/catalog/data/competitors/competitors.json`.
- Evidence basis: source-first. No test, check chain, dispatcher probe or live model provider was run. Nothing in this report is **runtime-probed**; runtime behaviour is **not re-probed**.

## Fixed audit configuration

| Knob | Value |
|---|---|
| Seed reasoned about | `audit-npc-orchard-2026` (chosen for this audit; not executed) |
| Ruleset | `realism_v1` (the only ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1 crop year, 4 phases per day = 1,460 ticks |
| Competitor catalog | bundled 4-row `competitors.json` (`npc-hansen`, `npc-orchard`, `npc-prairie`, `npc-willow`) |
| Farm opening NAV reference | 35,110,638c (committed artifact `docs/reference/scripted-year-baseline.json`, seed 1) - dated evidence |

The chosen seed only fixes *which* deterministic path is reasoned about; the bounds quoted below hold for every seed because they are derived from the source formulas.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The row is loaded once, the arena is installed at run open, the tick system runs and is idempotent on a repeated clock, the tool path is registered once, and the arena persists and revalidates. But the competitor's demand is pooled into a permanently saturated elevator, its contractor and market-clearing pressure never reach the booking or pricing paths, and its published slot owner is a rotation label, not an owner.
- **Economic result: Not established.** The engine NAV path for every catalog competitor is monotone increasing (the minimum daily return is positive), the market basis is never moved by NPC supply, and the relative-NAV row therefore always shows the farm last at open and widening. `npc-orchard` in particular has **zero marginal effect** on the shared elevator and the NAV adjustment because the pool is capped at capacity even without it.

## Stage index

| # | Document | Stage verdict |
|---|---|---|
| 1 | `stage-01-catalog-identity.md` | Fully functional |
| 2 | `stage-02-seeded-opening.md` | Fully functional |
| 3 | `stage-03-tick-advancement.md` | Partially functional |
| 4 | `stage-04-shared-arena.md` | Partially functional |
| 5 | `stage-05-reporting.md` | Partially functional |

## Findings at a glance

Open findings (details and fixes in `findings-and-fixes.md`): **5 High, 6 Medium, 3 Low**.

| ID | Severity | One line |
|---|---|---|
| NO-05 | High | Engine arena and runner arena still coexist; no fixed-seed replay proof. |
| NO-06 | Medium | Capacity magnitudes are provisional (estimate/low provenance). |
| NO-07 | High | Pooled NPC elevator demand saturates every shared slot; orchard is marginal-zero; every buyer band is charged the same queue. |
| NO-08 | High | Contractor/labour arena shares are display-only; `contractorSource: npc_arena` contradicts the seeded-market numbers actually quoted. |
| NO-09 | High | Shared-market clearing/basis is display-only; NPC acres never move market prices. |
| NO-10 | Medium | NAV adjustment is a constant -20 bps rescale of both endpoints, booked into `environmentalQuality` with no producer entry. |
| NO-11 | Medium | `farmBookedUnits` mirror is lost for >7-day-ahead bookings, never released, and can exceed capacity. |
| NO-12 | Medium | `CreateRunOptions.competitors` is declared but ignored; the arena and its side effects are unconditional. |
| NO-13 | Medium | `SharedElevatorSlotState.ownerId` attributes pooled bookings to one rotating owner. |
| NO-14 | Medium | Free-capacity readouts disagree with the booking gate (NPC/farm bookings omitted in different places). |
| NO-15 | Low | `starting_parcel_ids` is validated but never consumed; all four competitors claim the same parcel. |
| NO-16 | Low | Competitor tool domain missing from the tool map; `get_competitors` is not in the text-prompt priority slice. |
| NO-17 | High | NPC NAV has no downside path in the engine tick, so relative NAV is not a meaningful economic comparison. |
| NO-18 | Low | `advanceCompetitorArenaState` advances one day per call regardless of elapsed days. |

Resolved prior findings (verified in current source, deliberately not re-reported): NO-01/NO-02/NO-03 (dead NAV lever, unwired runner helpers) and NO-04 (single-owner/zero-occupancy arena) - see `findings-and-fixes.md`.

## Files

- `README.md` - this index.
- `stage-01-catalog-identity.md` .. `stage-05-reporting.md` - one document per section-3 stage, each with an evidence matrix and the full trace.
- `findings-and-fixes.md` - ranked findings, exact file/symbol fix, positive and negative regression scenario.
- `verification.md` - what was checked, what was not, evidence classes and limits.

## Method notes

- Source first: `lat.md/` (non-test Markdown), `README.md` and `CHANGELOG.md` were read before any prior audit. Prior reports and the committed e2e spec were consulted only afterwards, and they are treated as **historical** - they cannot establish current status.
- A competitor is a scripted actor: it must never read live farm state. `advanceCompetitorArenaState` reads only the arena, the competitor catalog and the completed clock (source-verified).
- Arithmetic is source-derived. It can prove an impossibility (e.g. pooled bookings >= capacity), but it cannot prove a dispatcher path succeeds. No runtime claim in this report is labelled otherwise.
