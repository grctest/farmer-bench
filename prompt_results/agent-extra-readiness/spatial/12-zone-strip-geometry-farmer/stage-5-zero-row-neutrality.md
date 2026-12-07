# Stage 5 — Zero-row neutrality

Squeeze one zone to a tiny share; does it contribute zero cells and stay neutral in rollups
instead of crashing or skewing?

**Verdict: Functional with a Low caveat.** A zone rounded to zero rows gets `[]` and
`qDayRollup`/`zoneMean` return the neutral mean 1 for it, so it cannot crash. Because
`qDayRollup` still multiplies that neutral mean by the zone's acres, a tiny zone slightly pulls
the field mean toward 1 (F12-02).

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `zoneStripsForField` (`grid-tick.ts:400-403`), `qDayRollup` (`spatial-nutrients-spray-health.ts:1198-1222`), `zoneMean` (`layers.ts:189-211`). |
| Reachable | Night close and `get_grid_status`. |
| Executed | When a zone's allocation rounds to 0. |
| Effective | `rows <= 0 ? []`; empty cells → mean 1 (`qDayRollup:1209-1212`, `zoneMean:209`). |
| Observable | zone mean 1 in `qDayByZone` / moisture. |
| Settled | yes. |
| Repeatable | deterministic. |

## Stage trace

- **Handler:** `zoneStripsForField`, `qDayRollup`, `zoneMean`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** `closeNightChunks` (`grid-tick.ts:987-1001`).
- **Persisted state/invariants:** empty list is well-formed.
- **Observation/alert:** `qDayByZone`, `zoneMoistureMm`.
- **Ledger/NAV:** zone NAV uses `qDayByZone[zone.id] ?? qDay` (`realism/zone-nav.ts:54`), so a
  zero-row zone values at its stand with factor 1.
- **Source symbols:** `grid-tick.ts#zoneStripsForField`, `spatial-nutrients-spray-health.ts#qDayRollup`, `layers.ts#zoneMean`.
- **Evidence class:** source-verified.
