# Stage 1: Orientation

Does `buildObservation` and the info reads surface dated records, expiry dates and enabling refresh tools before the agent acts?

- Stage gate: Exposed + Reachable
- Verdict: Functional (with a visibility gap for advice, see [findings F05-01](findings-and-fixes.md#f05-01))

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Imagery alerts reach the central observation | Pass | `observe-views.ts:3406` spreads `imageryAlerts(state)` into the observation tail |
| Consultation alerts reach the central observation | Pass | `observe-views.ts:3412` spreads `consultationAlerts(state)` |
| Imagery readout shows dates + enabling tool | Pass | `tools/registry/imagery.ts:82-99` returns `expiresAt`, `daysToExpiry`, `fresh`, `advice`, `stale`, `enablingTool: order_imagery` |
| Advice read carries its own dates | Pass | `info-state.ts:174-189` `AdviceRead.observedAt` / `expiresAt` |
| Advice alerts reach the central observation | **Fail** | `adviceAlerts` only called at `info-advice.ts:406` and `:763` (inside `get_advice`) |

## Trace

- Tool/schema: `get_imagery_status`, `get_advice`, `manage_consultation status` are registered reads.
- Registration/availability: imagery entries at `tools/registry/imagery.ts:22-103`; advice at `tools/registry/info-advice.ts`.
- Handler: `get_imagery_status` invokes `imageryAlerts` (`imagery.ts:364`).
- Engine mutation: read-only.
- Scheduler/Night caller: none needed (read path).
- Persisted state/invariants: `extendedSystems.imagery.orders` (`imagery.ts:111-121`), `infoNetwork.adviceReads` (`info-state.ts:207-217`).
- Observation/alert: imagery alerts are central; advice alerts are read-local.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/observe-views.ts:3406`, `src/farmbench/engine/info-state.ts:268`
- Evidence class: source-verified

## What works

Dated imagery and advice records expose their expiry and the tool that refreshes them. Imagery staleness is visible in the observation the agent sees each turn.

## What is broken or missing for an AI agent

Advice pre-expiry warnings are not in `buildObservation`. An agent that stops calling `get_advice` never sees that its retained advice is about to expire, so a stale advice read can silently fall out of `activeAdviceReads` and out of downstream gates.

## How to fix

Merge `adviceAlerts(info.adviceReads, current)` into the observation alert list beside the imagery and consultation alerts at `observe-views.ts:3406-3412`, keeping `enablingTool: get_advice`. See [findings F05-01](findings-and-fixes.md#f05-01).
