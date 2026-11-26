# Stage 1 — Identity, service ID and discovery

**Stage verdict: Partially functional.** The neighbour apiary exists exactly as specified in the catalog and is not bookable as a generic contractor, but the agent-facing observation omits its `kind`/name and no opportunity hint points to the real contract surface.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `neighbour-apiary` = "Willow Creek Apiary", `kind: beekeeper`, `distance_km: 0.6`, `bearing: west`, `standing: 50` | source-verified | `src/farmbench/catalog/data/community/neighbours.json:28-38` | PASS |
| Neighbour loaded into state with kind/distance/bearing/standing/sensitiveCrop | source-verified | `src/farmbench/engine/scenario.ts:470-478,524` | PASS |
| Not a bookable specialist — contractor services exclude beekeeper/pollination | source-verified | `tools/registry/machinery.ts:92-102` (`CONTRACTOR_SERVICES`), `tools/registry/advanced-systems.ts:111-117` (`PUBLISHED_CONTRACTOR_SERVICES`), `tools/registry/machinery.ts:845-890` (`get_contractor_market`/`hire_contractor`) | PASS |
| Real booking surface is `manage_bees` with `offers`/`accept_contract`/`inspect_contracts` | source-verified | `tools/livestock/apiary.ts:13-25,41-53`; `tools/livestock/registry-apiary-contracts.ts:185-199,228` | PASS |
| Standing and distance discoverable | source-verified | `engine/observe-views.ts:1075-1081` (neighbours slice: id, distanceKm, bearing, sensitiveCrop, standing) | PASS |
| Beekeeper **kind** and **name** discoverable to the agent | source-verified | `engine/observe-views.ts:1075-1081` exposes no `kind`/`name`; `custom-job-market.ts` is a separate path | FAIL (BP-08) |
| No alias lets a caller forge the apiary identity | source-verified | No `offer_id`→`offerId` alias (`tools/registry-types.ts:206-269`), no caller-supplied neighbour/fee args in `manageApiaryContracts` | PASS |

## Full trace

- **Public tool/action + exact schema.** `manage_bees`, domain `apiary`, action `manage`, phase `M/A/E` (`tools/livestock/apiary.ts:41-53`). No hand-written `inputSchema`; provider-facing schema is the generated closed fallback (`tools/registry.ts:392-402`), with keys from `input-schema-fallbacks.ts:422-463` — `action`, `offerId` (:462), `hiveCount` (:463), `fieldId`, `cropId`, `colonyId`. Dispatcher validation schema is `validationSchemaFor(domain)` built from `VALIDATION_ARG_KEYS` (`tools/registry.ts:315-324`), which includes `offerId`/`hiveCount` via `raw.all` (verified in `input-schema-fallbacks.json`). No required-arg alternatives for `manage_bees` (`tools/registry.ts:259-313`).
- **Registration / availability predicate.** Single registration (only `tools/livestock/apiary.ts:45` declares `name:'manage_bees'`); duplicate-name guard at `tools/registry.ts:431-441`. `providerVisibleTools` excludes placeholders only (`registry.ts:520-522`) — `manage_bees` is visible. `availableToolsForState` filters by phase + `available`/`prerequisite` + livestock-only set (`registry.ts:498-517`); `manage_bees` has no predicate and is not in `LIVESTOCK_ONLY_TOOLS`, so it is reachable in M/A/E regardless of apiary existence.
- **Handler.** `invokeApiaryTool` routes the three actions to `manageApiaryContracts` (`apiary.ts:20-25`); all other actions fall to `manageBees` (`registry-livestock-bees.ts`).
- **Engine mutation.** Identity is read-only for this stage; no mutation. `createApiarySystem` reads `nearestSensitiveNeighbour` (`engine/bees.ts:858`) for siting, and beekeeper spray fallout resolves the beekeeper neighbour by `kind === 'beekeeper'` (`bees.ts:1442-1460`).
- **Scheduler/Night caller.** Apiary system runs every tick via `systems.ts:188`, chained by `runTick` (`tick.ts:99-101`); no identity mutation at Night.
- **Persisted state + invariants.** Neighbours live on `state.neighbours` (`engine/state/types.ts`); loaded from catalog at `scenario.ts:470-478`. `assertStateInvariants` does not assert neighbour identity for contracts.
- **Observation/alert.** `buildObservationContext` neighbour projection at `observe-views.ts:1075-1081` — standing/distance/bearing/sensitiveCrop present, kind/name absent (BP-08). No pollination opportunity in `profit-opportunities.ts` or `providers/prompt.ts` (grep: no hits).
- **Ledger/NAV settlement.** None for identity; neighbour standing participates in environmental NAV adjustments (`CHANGELOG.md:20`, `scoring.ts` environmental quality), not contract settlement.
- **Evidence class:** all claims above are **source-verified**; opening state is the recorded default scenario; no runtime probe.

## Findings

- **BP-08 (Medium)** — kind/name not observable and no opportunity hint; COUNTERPARTY has no beekeeper key (`engine/reputation.ts:18-28`). See `findings-and-fixes.md`.
