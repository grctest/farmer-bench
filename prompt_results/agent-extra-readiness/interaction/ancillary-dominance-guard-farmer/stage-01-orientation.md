# Stage 1 — Orientation

Do observation tools surface the ancillary cap, remaining dominance headroom and strike status before the agent acts?

## Verdict: Partial

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_observation` (`observeToolEntries`, order 0) |
| Registration/availability | Read-only, phase `'*'` (`lat.md/tool-catalog.md`) |
| Handler | `src/farmbench/engine/observe-views.ts` customHire slice |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | reads `state.extendedSystems.ancillary` |
| Observation/alert | `slices.customHire.capCents`, `slices.customHire.offers`, `enablingTool` |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/observe-views.ts:1310-1331` |
| Evidence class | source-verified |

## Trace

The observation exposes a `customHire` slice only when `publishedCustomWorkOffers(state)` is non-empty (`observe-views.ts:1310-1319`). Its `capCents` is the **season** remaining room, computed from `seasonAncillaryRemainingCents(ancillary.incomeCents)` and is `null` before any ancillary income has been recorded (`observe-views.ts:1323-1328`).

What is missing for the agent:

- No **per-phase cap** or per-phase remaining headroom (`PHASE_CAP_CENTS` is not read by any observation path).
- No **strike / phase-lock status**. Failure counts and locked calls live in the dispatcher session (`src/farmbench/runner/dispatcher.ts:292-293`) and are surfaced only in tool-result telemetry (`SessionOperatorTelemetry.phaseLocks`, `dispatcher.ts:559-560`), not in `buildObservation`.
- The slice disappears entirely when no offers are posted, so a wage-only agent sees no ancillary cap at all.

The doc intent (`lat.md/enterprise-economics.md:13`) is that the cap is published; it is published only for the season and only conditionally. See finding ADG-L1 in [findings-and-fixes.md](findings-and-fixes.md).

## Evidence class note

Source-verified; no dispatcher probe was run (runtime not re-probed).
