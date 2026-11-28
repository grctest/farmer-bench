# Stage 06 — Observation and alerts (nitrogen fertilizer)

**Intent.** Status/scouting tools and `buildObservation` disclose inventory, rate, window and next enabling tool.

| Gate | Current source | Result |
|---|---|---|
| Input market | `get_input_market` exposes catalog price/availability | Pass |
| Crop scouting | scouting/observation views expose soil N/sufficiency and field prescriptions | Pass |
| Enabling tools | notices map to `order_input`/`start_work_order` where published | Pass |
| Schema drift | fallback `order_input` over-advertises keys | F-I4 |

**Evidence matrix:** input market [source-verified Pass]; scouting [source-verified Pass]; notice map [source-verified Pass]; schema drift [source-verified F-I4].

**Findings:** F-I4 (Low). **Regression:** + agent sees price/inventory/rate/window and next tool; - empty inventory -> `order_input` hint.
