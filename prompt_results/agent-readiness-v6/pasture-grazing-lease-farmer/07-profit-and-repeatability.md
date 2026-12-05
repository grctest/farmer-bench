# Stage 7 — Profit and repeatability (81)

| Dimension | Evidence (source-verified; runtime NOT probed) |
|---|---|
| Loop | lease_pasture (stage 2) → assign (stage 3 field path) → nightly regrowth+intake (stages 4–6) → rent day1/215. Two rotation/rest cycles via **paddocks**: not reachable from fresh opening (stage 3 deadlock) |
| Repeatability | field forage regrows nightly to 4,000 cap (`livestock.ts:431-440`) — second cycle source-plausible; paddock forage only depletes (no nightly regrowth, stage 4) |
| Guard paths | failed-infra assignment block, unknown field/paddock/herd, fence/rest/water gates (with caller-tMinC caveat) — reject non-destructively in handlers read |
| NAV | rent via contracted liability; reserve value/feed outcomes via herd state; mint path (F-GRAZE-2) bypasses rent entirely for paddock forage |
| Economics | honest path: rent at clamped band per acre/AUM (`lease-engine.ts:95-104`) vs intake capped at 25% of standing kg/ha×ha per tick and 0.6×daily×/4 wanted — profitability depends on herd prices outside this audit; **no source arithmetic proves or disproves persona profit**. Dishonest path: free establish + unbounded graze days ⇒ unbounded reserve value — profitability "achievable" only by exploit |
| File:symbol | `engine/scoring.ts#scoreFarmRun`; `engine/lease-engine.ts#GRAZING_ACRES_PER_AUM` |
| Verdict | Technical: Partially functional (field path), paddock loop Not functional from fresh opening. Economic: **Not verifiable**; do not read the mint path as viability. |

No 365-day run executed (prohibited); "lease payment + two cycles" is source-traced for the field path only.
