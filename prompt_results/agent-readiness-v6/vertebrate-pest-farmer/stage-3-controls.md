# Stage 3 - Controls

Discover species targets, crop coverage, cost and efficacy for exclusion, netting, repellent and rodent profiles before installing.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `WILDLIFE_CONTROLS` and `wildlifeControlCatalogue` are exported. |
| Reachable | Pass | Static catalogue; `get_wildlife_status` also returns per-control recommendations. |
| Executed | Pass | Profile data drives install cost, efficacy decay and target matching. |
| Effective | Pass | Targets, efficacy, persistence and habituation are all published. |
| Observable/recoverable | Pass | Catalogue rows carry `enablingTool: install_wildlife_control`. |
| Settled/durable | N/A | Static discovery. |
| Repeatable/economical | N/A | Discovery only. |

## Trace

- **Tool/schema:** `get_wildlife_status`; `install_wildlife_control` accepts `controlId`/`control_id`.
- **Registration/availability:** static profile table; status is phase `*`.
- **Handler:** `wildlifeControlCatalogue` maps profiles to id, targets, cost/acre, efficacy, persistence, habituation and enabling tool (`src/farmbench/engine/wildlife.ts:173-191`); install response includes the full catalogue (`src/farmbench/tools/registry/wildlife.ts:743`).
- **Engine mutation:** none for discovery.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none.
- **Observation/alert:** control recommendations include threshold, net benefit per acre and whole-field benefit (`src/farmbench/tools/registry/wildlife.ts:206-231`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` (`96-133`); `#wildlifeControlCatalogue`.
- **Evidence class:** source-verified.

## Stage result

Control discovery is fully functional. The four profiles cover deer, birds, general repellent targets and voles, with published cost and efficacy bands.
