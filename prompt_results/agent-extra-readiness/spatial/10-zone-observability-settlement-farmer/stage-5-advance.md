# Stage 5 — Advance

Drive `advanceAllZones`; does each planted zone advance once per tick, with none skipped or
double-stepped?

**Verdict: Functional.** `advanceAllZones` maps each zone through `advanceZoneTick` exactly
once; failed/standless zones are returned unchanged, and the agronomy caller advances each
croppable zone once per phase.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `advanceAllZones` (`crop-zones.ts:696-701`). |
| Reachable | Live from agronomy (`agronomy.ts:2103`). |
| Executed | Every phase for fields with zones (except energy-use/fully-committed/pond fields,
  `agronomy.ts:2084-2091`). |
| Effective | `zones.map(zone => advanceZoneTick(zone, input))`; one GDD slice per call
  (`gddScale: frost ? 0 : 0.25`, `agronomy.ts:2111`). |
| Observable | Zone GDD/stage via `get_zone_detail`. |
| Settled | Zone stand state written back into the field (`agronomy.ts:2115-2118`). |
| Repeatable | Deterministic; weather is seed-addressed. |

## Stage trace

- **Tool/schema:** none (engine system).
- **Registration/availability:** agronomy system in the canonical tick order.
- **Handler:** `advanceAllZones` → `advanceZoneTick`.
- **Engine mutation:** zone `cropStand` GDD/stage/quality.
- **Scheduler/Night caller:** agronomy runs each phase; four × 0.25 = one day of GDD.
- **Persisted state/invariants:** zone stand on field.
- **Observation/alert:** stage visible per zone.
- **Ledger/NAV:** via stand quality/valuation.
- **Source symbols:** `crop-zones.ts#advanceAllZones`, `crop-zones.ts#advanceZoneTick`,
  `agronomy.ts:2103`.
- **Evidence class:** source-verified.

No zone is double-stepped: each phase calls the map once, and excluded zones are filtered out
before the map (`agronomy.ts:2104`).
