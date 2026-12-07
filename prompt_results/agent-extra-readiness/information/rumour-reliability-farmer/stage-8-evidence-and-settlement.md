# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the trust signal drove real decisions?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Deterministic season-long rumour stream | Yes by construction | `info-network.ts:342-362` |
| Trust signal drives a decision automatically | **No** | no consumer of rumour metadata |
| Flag drives a decision | Narrowly (advice fidelity) | `info-advice.ts:565` |
| Runtime A/B re-probed | **No** | dispatcher probe not authorized |
| Mechanic is cosmetic overall | Partly | trust metadata is read-only; flag effect is real but narrow |

## Trace

- Tool/schema: `get_observation` and `attend_event`.
- Handler: `seededBriefingRumours`, `attendEvent`.
- Scheduler/Night caller: none.
- Persisted state/invariants: `knowledgeFlags` bounded by the events catalog.
- Observation/alert: rumours and flags published.
- Ledger/NAV: only event fees.
- Source symbol: `src/farmbench/engine/info-network.ts#seededBriefingRumours`.
- Evidence class: source-verified; runtime not re-probed.

Verdict: Partially functional. Without a rumour-consuming decision path the trust signal cannot be shown to drive outcomes; the flag effect is real but limited to advice noise.
