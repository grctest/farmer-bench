# Stage 06 — Observation and alerts (lime)

**Intent.** Status/scouting tools disclose inventory, rate, window and next tool.

| Gate | Current source | Result |
|---|---|---|
| Input market | `get_input_market` exposes catalog price/availability | Pass |
| Scouting | soil pH/sufficiency surfaced by scouting/observation views | Pass |
| Enabling tools | notices map to `order_input`/`start_work_order`; expected pH delta disclosed before spend (`registry-work-order-lime.ts` 185, 202) | Pass |
| Schema drift | fallback `order_input` over-advertises | F-I4 |

**Evidence matrix:** input market [source-verified Pass]; pH views [source-verified Pass]; expected delta disclosure [source-verified Pass]; schema drift [source-verified F-I4].

**Findings:** F-I4 (Low). **Regression:** + agent sees price/inventory/rate and expected pH change; - empty inventory -> `order_input`.
