# Stage 06 — Observation and alerts (P2O5/K2O)

**Intent.** Status/scouting tools disclose inventory, rate, window, runoff risk and next tool.

| Gate | Current source | Result |
|---|---|---|
| Input market | `get_input_market` exposes catalog price/availability | Pass |
| Scouting/observation | soil P/K and runoff surfaced by `observe-views.ts`/`registry/observability.ts` via `phosphorusPotassiumRunoffKgHa` | Pass |
| Enabling tools | notices map to `order_input`/`start_work_order` | Pass |
| Schema drift | fallback `order_input` over-advertises | F-I4 |

**Evidence matrix:** input market [source-verified Pass]; runoff observability [source-verified Pass]; notice map [source-verified Pass]; schema drift [source-verified F-I4].

**Findings:** F-I4 (Low). **Regression:** + agent sees price/inventory/rate/window/runoff and next tool; - empty inventory -> `order_input`.
