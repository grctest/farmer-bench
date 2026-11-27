# Stage 1 — Catalog identity (`npc-hansen`)

**Frame:** seed `farmbench`, ruleset `standard`, 365-day horizon. Source-only; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Class | Result |
|---|---|---|---|
| `npc-hansen` loads once from catalog | `src/farmbench/catalog/data/competitors/competitors.json:5-17`; `engine/competitor-arena.ts#createCompetitorArenaState:140-156` | source-verified | Present (first of 4 definitions) |
| Bounded, non-leaking opening economics | `competitor-arena.ts#competitorOpeningEconomics:50-73`; `#competitorJitter:44-48` | source-verified | NAV ±2%, standing 50±5, cash 22% NAV (`conservative`) |
| No caller-supplied strength accepted | `competitorState:75-95` derives all fields from definition + seed | source-verified | Present |

## Complete trace

- **Exposed:** the catalog row is the only source of `id`, name, acres (640), crops, labour crew (3), machines (6), `contractor_capacity_pct` (35) and `behaviour` (`conservative`). There is no second NPC registry entry.
- **Reachable:** `createCompetitorArenaState` throws only for an empty seed (`competitor-arena.ts:144-146`) and is called from `engine/facade.ts:164-168` when `catalog.competitors` is present.
- **Executed:** `competitorJitter(`${seed}:${definition.id}`)` hashes through `canonicalHash`; every economic field is derived from the definition plus that jitter. No tool argument reaches this path.
- **Effective:** opening values are persisted on `NpcCompetitorState` (`competitor-arena.ts:81-94`) and published by `publicCompetitorRows` (`232-237`) and `competitorArenaSummary` (`245-285`). For npc-hansen the noise is a deterministic function of seed `farmbench` + id; a different seed changes the opening within the published bounds.
- **Observed vs hidden:** the full row (including `navCents`, `cashCents`, `standing`) is exposed through `get_competitors`; no seed, private farm state or caller-forged value is exposed. A committed-artifact reading of `lat.md/events-markets.md#Supply shocks and competitors` describes the same ±2%/50±5/12–22% opening rule.
- **Settled/durable:** the opening state is written once into `state.competitors` and survives subsequent tick refreshes because the system maps over existing entries.

## Verdict

**Fully functional** for identity and opening economics. No finding at this stage.
