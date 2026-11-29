# Stage 1 — Opening

**Verdict:** Fully functional. The arena is created at run open from the validated competitor catalog and the shared seed; opening economics and booked units are written once.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Opening economics | `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics:51` | source-verified | pass |
| Booked units | `competitor-arena.ts#competitorBookedUnits:28` | source-verified | pass |
| Arena creation | `competitor-arena.ts#createCompetitorArenaState:140`; caller `facade.ts:167` | source-verified | pass |
| Dispatcher wiring | `runner/dispatcher.ts:462` (`createCompetitorSystem`) | source-verified | pass |

## Complete trace

- **Exposed:** `get_competitors`, `get_shared_market`, `get_elevator_slots` provider-visible with no shadow actor (`tools/registry/foundation.ts:160-170`).
- **Reachable:** created at run open from catalog + non-empty seed (`competitor-arena.ts:144`).
- **Executed:** every competitor seeded once from catalog definition and shared seed.
- **Effective:** booked units occupy elevator slots; opening NAV/standing are deterministic.
- **Observable/recoverable:** `publicCompetitorRows` and summary disclose arena without hidden state.
- **Settled/durable:** arena persisted on `state.competitors`.
- **Repeatable/economical:** a fresh run creates a fresh arena; no double seeding source-identified.
- No open finding in this stage.
