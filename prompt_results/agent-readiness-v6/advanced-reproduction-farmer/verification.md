# Verification

Static re-verification on 2026-12-29 against current `src/farmbench` and
`lat.md`. No runtime probe was executed. Evidence classes: `source-verified`,
`committed-artifact` only.

## Run / artifact context

No run was executed. The persona's intended configuration is `--seed 1`,
ruleset `standard`, standard opening scenario (layer-only, 10,000,000 c),
livestock detail `individual`, horizon 365 days / 1,460 ticks. The committed
schema artifact `docs/reference/tools/livestock-9.json` was consulted only as
`committed-artifact` and is not current proof; the current schema was read from
`src/farmbench/tools/input-schema-fallbacks.ts` and `registry-types.ts`.

## Source symbol anchors

All cited anchors were located by file and exported symbol name; occurrence
counts are non-zero beyond the declaration.

| Anchor | File | Present | Exported |
|---|---|---|---|
| `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes |
| `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` | yes | yes | yes |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes |
| `src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS` | yes | yes | yes |
| `src/farmbench/engine/advanced-reproduction.ts#breedable` | yes | yes | yes |
| `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` | yes | yes | yes |
| `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` | yes | yes | yes |
| `src/farmbench/engine/livestock-ration.ts#conceptionProbability` | yes | yes | yes |
| `src/farmbench/core/rng.ts#RNG_STREAMS` | yes | yes | yes |
| `src/farmbench/engine/livestock-genetics.ts#syncProtocolSireSelection` | yes | yes | yes |
| `src/farmbench/engine/livestock-genetics.ts#syncProtocolConception` | yes | yes | yes |
| `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` | yes | yes | yes |
| `src/farmbench/engine/advanced-reproduction.ts#EMBRYO_TRANSFER_SUCCESS` | yes | yes | yes |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes |
| `src/farmbench/engine/systems.ts#createStandardSystems` | yes | yes | yes |
| `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` | yes | yes | yes |
| `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` | yes | yes | yes |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes |
| `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth` | yes | yes | yes |
| `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts` | yes | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes |
| `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | yes | yes | yes |
| `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` | yes | yes | yes |
| `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability` | yes | yes | yes |
| `src/farmbench/engine/livestock-cohorts.ts#writeHerdCalvingGenetics` | yes | yes | yes |
| `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS` | yes | yes | yes |

## Registry / dispatch parity checks

| Check | Result | Evidence | Class |
|---|---|---|---|
| 3 tools registered once each | Pass | `advancedReproductionToolEntries`; `TOOL_REGISTRY` spread at `registry.ts:212`; no duplicate names | source-verified |
| Provider-visible, not placeholders | Pass | `PLACEHOLDER_TOOL_NAMES` excludes them; `exportToolSchemas` uses `TOOL_REGISTRY` | source-verified |
| Phase/domain wiring | Pass | booking/transfer `M/A/E` `livestock`; status `*` | source-verified |
| `protocolId` admitted | Pass | `REPRODUCTION_ID_ARG_KEYS` + `TOOL_ARG_KEYS_BY_NAME` + alias mirror | source-verified |
| `donorHerdId`/`recipientHerdId` admitted | Pass | `REPRODUCTION_ID_ARG_KEYS`, `TOOL_ARG_ALIASES` (`donorId→donorHerdId`, `recipientId→recipientHerdId`), raw table | source-verified |
| `semen_sku` advertised but ignored | Partial | provider schema includes it (`raw` table); handler never reads it | source-verified |
| Required args | Fail (Low) | not in `REQUIRED_TOOL_ARGS`; empty calls return domain codes | source-verified |
| Availability excludes only without livestock | Pass | `LIVESTOCK_ONLY_TOOLS` includes booking/transfer, not status | source-verified |
| Dispatcher normalization before handler | Pass | `invokeToolCore` (`dispatcher.ts:1401`) applies `normalizeToolArgKeys`, then `validateToolArgs` | source-verified |

## Mutation / persistence checks

| Check | Result | Evidence | Class |
|---|---|---|---|
| One incomplete protocol per herd | Pass | `protocols.some(!completed)` → `PRECONDITION_FAILED` | source-verified |
| Protocol record cap + pruning | Pass | `FOUNDATION_BOUNDS.maxSyncProtocols` (8) pruning; invariant `protocols.length > 8` | source-verified |
| Protocol completion is one-time | Pass | `completed`/`succeeded` persisted; resolver skips completed | source-verified |
| AI-date year rollover | Pass | `aiOrdinal`/`aiYearIndex` arithmetic | source-verified |
| ET distinct herds + species + open + area readiness | Pass | `transferEmbryo` checks | source-verified |
| ET cost and cash | Pass | 250,000 c debit `veterinary` / credit `cash` | source-verified |
| ET seeded success | Pass | `breeding.conception` draw < 0.5 | source-verified |
| ET unique id | Pass | includes year/day/recipient/global sequence | source-verified |
| ET donor trail | Fail (Medium) | recipient-only record; donor unconstrained | source-verified |
| ET global lifetime cap | Fail (Medium) | 8, no pruning; no per-herd invariant bound | source-verified |
| ET donor genetics on Night calving | Fail (High) | stamp cleared, no genetics record written | source-verified |
| Gestation with existing loss/colostrum path | Pass | `advanceHerdGestation` + `recordHerdBirth` | source-verified |
| Balances / invariants | Pass | `pay()` balanced; ledger cash mirrored; invariants cover shapes | source-verified |

## Evidence that re-checks the prompt's post-remediation notes

| Prompt note | Re-check result | Evidence |
|---|---|---|
| AR-01/AR-02 not reproducible | Confirmed not reproducible | keys/aliases present |
| `scheduleSyncProtocol` rolls `aiDay` into next year | Confirmed fixed | `aiOrdinal`/`aiYearIndex` |
| Residual Low F6 — ET forecast row clamps `dueDay` to day 365 same year | **Not reproducible** | current code computes `dueYearOffset`, 1..365 `dueDay`, `dueYearIndex` |
| Timed AI never receives sire/semen/nitrogen (Medium) | **Still open** | `advanceReproductionNight` called with no insemination |
| 8-protocol cap lifetime (Medium) | **Fixed** | completed-record pruning |
| `transferEmbryo` skips age/condition check (Medium) | **Fixed** | `isBreedingReady(recipient)` |
| Embryo transfers unbounded + one-sided donor trail (Medium) | **Partially stale**: now globally capped at 8 lifetime; donor trail still one-sided, no pruning | `transferEmbryo` |
| Unique transfer id resolved | Confirmed | `ET-…-${globalTransfers+1}` |

## lat.md references consulted (all present)

`lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/finance.md`,
`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
`lat.md/tools.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`,
`lat.md/simulation.md`, `lat.md/scoring.md`, `lat.md/lat.md`,
`lat.md/provenance-integrity.md`, `README.md`, `CHANGELOG.md`.

## Verification summary

- Anchors checked: 36; missing: 0; unexported: 0; zero-caller: 0.
- Open findings: 1 High, 4 Medium (incl. 1 economic), 3 Low.
- Runtime probes: none (not authorised). No `bun test`, no check chain, no
  model provider.

