# Verification — neighbour farmer

## What was done

- Read the full prompt (`plan-prompt/workers-11-neighbour-farmer.md`) and all non-test `lat.md/*.md` files (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treated `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current map; did not use `plans/` or `deferred/` for status.
- Re-derived findings from current `src/` before consulting prior audits. `lat search`/`lat locate` returned no results, so direct reads were used.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/scheduler → observation → ledger/scoring → invariants for the community tools, and searched for callers of every named helper.

## What was NOT done (authorization boundary)

- **No dispatcher probes.** Runtime behaviour is **not re-probed**.
- No `bun test`, no full `bun run check` chain, no live model provider, no edits to source/tests/catalogs/config/`lat.md/`, and no writes outside `entity-readiness/workers/neighbour-farmer/`.
- No claim of runtime success is made. All material claims are labelled `source-verified`, `committed-artifact`, or `historical`.

## Evidence-class ledger

| Class | Used for |
|---|---|
| `source-verified` | Catalog values, registry entries/schemas, availability predicates, handler bodies, engine mutations, Night callers, persisted state, invariants, observation, ledger/scoring, source arithmetic (e.g. standing multipliers, capacity overbooking, fractional-quantity invariant breach). |
| `committed-artifact` | README/CHANGELOG statements about the scripted reference baseline, published profitability flags and prior remediation history. Dated evidence, not proof of today's runtime. |
| `historical` | Prior-audit IDs/probes were not used to establish status; no historical claim is load-bearing in this audit. |
| `runtime-probed` | **None.** |

## Persona and horizon

Fixed lens for any arithmetic or reachability claim: **seed 1 / ruleset `standard` / default opening scenario / horizon 365 days (one crop year)**. Source-derived arithmetic can establish impossibilities (e.g. the 40%-NPC-occupied slot still allowing a full 5,000 bu player booking; a fractional lot failing the safe-integer invariant), but it cannot prove a dispatcher path succeeds.

## Gate summary (all 13 stages)

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Identity | pass (relationship), fail (NPC in standard) | pass (relationship), fail (NPC) | n/a reads | pass identity | pass | pass | not probed |
| 2 Relations/trades | pass | pass | pass (NF-02 risk) | pass price/terms | pass | pass | not probed |
| 3 Standing/reputation | pass | pass | pass | pass | partial (NF-11) | pass | not probed |
| 4 Shared capacity | partial | partial (NF-03) | pass player | partial (NF-05/06) | pass | partial | not probed |
| 5 Trade validation/lend | pass | pass | pass (NF-02) | partial (NF-04) | partial | fail lend fee (NF-01) | not probed |
| 6 Prices/terms/settlement | pass | pass | pass (NF-02) | pass | pass | pass trade / fail lend | not probed |
| 7 Complaints/drift | pass | pass | pass | partial (NF-07/08) | pass | pass | not probed |
| 8 Performance/repair | pass | pass | pass | partial (NF-06) | pass | partial (NF-01) | not probed |
| 9 Duties | pass | pass | pass (NF-02) | partial (NF-04) | partial | fail lend (NF-01) | not probed |
| 10 Elevator/buyer/coop | pass | partial (NF-03) | pass player | partial (NF-05/06/10) | pass | partial | not probed |
| 11 Failure modes | pass | pass | pass | partial | pass | partial | not probed |
| 12 Economics/invariants | pass | pass | pass (NF-02) | partial | pass | partial (NF-01) | not probed / at risk |
| 13 Event durability | pass | pass | pass | partial (NF-07) | pass | pass | not probed |

## Key source symbols checked (file:line)

- `src/farmbench/catalog/community.ts#loadCommunityCatalog:9`, `#assertCommunityReferences:27`
- `src/farmbench/catalog/data/community/neighbours.json:5` (`neighbour-hansen`)
- `src/farmbench/catalog/data/competitors/competitors.json:5` (`npc-hansen`)
- `src/farmbench/tools/registry/community.ts#communityToolEntries:95`, `#trade_with_neighbour:325`, `#share_equipment:483`, `#donate:547`, `#file_complaint:671`, `#respond_to_complaint:850`, `#get_drift_risk:935`, `#applyCashLedger:68`, `#neighbourPriceCents:55`
- `src/farmbench/engine/community.ts#communityStandingBand:88`, `#communityStandingMultiplier:98`, `#communityTermsMultiplier:106`, `#complaintStandingDelta:130`, `#createNeighbourState:140`, `#findNeighbour:173`, `#adjustNeighbourStanding:300`, `#recordNeighbourComplaint:355`, `#driftComplaintRisk:380`, `#nearestSensitiveNeighbour:420`, `#applyCommunityComplaintEvents:875`, `#communityAlerts:974`, `#communityObservationBlock:753`
- `src/farmbench/engine/reputation.ts#COUNTERPARTY:18`, `#adjustReputation:119`, `#createReputationState:258`
- `src/farmbench/engine/negotiation.ts#createNegotiationSession:187` (only `counterpartyKind` writer; no neighbour classification)
- `src/farmbench/engine/competitor-arena.ts#competitorState:65`, `#elevatorSlots:88`, `#createCompetitorArenaState:115`, `#createCompetitorSystem:134`
- `src/farmbench/engine/facade.ts#createRun:163`; `src/farmbench/engine/run-config.ts#isCanonicalStandardConfig:318`
- `src/farmbench/engine/elevator.ts#buildSettlementTicket:755`, `#unifiedElevatorQueueBu:1046`, `#unifiedQueueIdleCostCents:1058`
- `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay:139`, `#bookedDeliveryBu:357`, `#unifiedReceivingQueue:376`, `#scheduleHaulBooking:418`
- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints:255`
- `src/farmbench/engine/observe.ts` / `observe-views.ts#...:1066,1075,2161`; `observe-alerts.ts:1350`
- `src/farmbench/engine/ledger.ts#postLedgerEntry:132`; `src/farmbench/engine/scoring.ts#standingCents:366`
- `src/farmbench/engine/state/invariants.ts#assertNonNegative:855`; `invariants-community.ts`; `invariants-advanced-systems.ts:613`
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY:380`, `#availableToolsForState:498`, `#providerVisibleTools:520`, `#exportToolSchemas:586`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs:39`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:881`, `#invokeTool:798`
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys:276`, `#TOOL_ARG_ALIASES:206`; `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:404`, `#fallbackArgKeysFor:574`

## Bottom line

Overall **Partially functional**; technical support **Partially functional**; economic viability **Not verifiable from a source-only audit**. The highest-severity defects are a caller-chosen cash mint (`feeCents` on `share_equipment`), a fractional-quantity path that breaks the next-tick inventory invariant, the NPC neighbour being absent from standard runs, and equipment lend/borrow not being a real machine transfer. Do not infer neighbour relationship profitability from the scripted reference or any single seed; re-run a fixed-seed dispatcher verification after NF-01/NF-02 are fixed.
