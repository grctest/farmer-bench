# Verification — `neighbour-coop`, `coop_contract` channel

## Method

1. Read the design docs first: root `README.md`, `CHANGELOG.md`, and the non-test Markdown directly under `lat.md/` (notably `community-welfare.md`, `marketing-channels.md`, `finance.md`, `events-markets.md`, `enterprise-economics.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `scoring.md`, `invariants.md`). `plans/` and `deferred/` were not used to establish current status.
2. Adopted the co-op-representative persona with seed `farmbench-audit-coop-01`, ruleset `standard`, default opening farm, 365-day / 4-phase horizon.
3. Re-derived reality from current source: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher validation/normalization/idempotency → handler → engine mutation → Night/finance composer → observation → ledger/NAV/scoring → `assertStateInvariants`.
4. Searched for callers of every named helper/constant and for the prior audit's COOP finding IDs. The prior packet in this folder and the `core_plans/_work/findings_index.jsonl` entries were treated as **historical leads only**; every current finding was re-derived from source.

## Evidence labels

- **source-verified** — derived from the current source/docs in this tree.
- **committed-artifact** — a committed catalog/data/doc file (dated evidence, not proof of runtime).
- **runtime-probed** — none in this audit.
- **historical** — prior report / plan / findings-index material, used only as a lead.
- Source-derived arithmetic was used only to establish the unreachable day-365 patronage top-up and the divergent capacity constants, never to assert dispatcher success.

## Symbol resolution (all source-verified against current tree)

- `src/farmbench/catalog/community.ts#loadCommunityCatalog`, `#assertCommunityReferences` — present, exported/private as noted; loads `data/community/neighbours.json`.
- `src/farmbench/tools/registry/community.ts#communityToolEntries` — present; `get_reputation`, `get_community`, `deliver_to_coop` each registered once, no placeholder/available/prerequisite predicate.
- `src/farmbench/engine/coop.ts#coopEquityValueCents`, `#capitalCallCents`, `#PATRONAGE_CASH_PCT`, `#COOP_PREMIUM_*` (the latter two constants live in `community.ts`/`coop.ts` respectively) — present with live callers in `scoring.ts`, `observe.ts`, `finance.ts`, `coop-system.ts`, `transfers-night.ts`.
- `src/farmbench/engine/community.ts#adjustNeighbourStanding`, `#communityStandingBand`, `#findNeighbour`, `#communityReport`, `#neighbourSaleBlock` — present.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY` (`coopContract: 'coop_contract'`), `#getCounterpartyReputation`, `#adjustReputation`, `#recordCommunityReputation` — present.
- `src/farmbench/engine/negotiation.ts#counterpartyKind` — present; `coop_buyer` vs `npc_farm`.
- `src/farmbench/engine/elevator.ts#buildSettlementTicket` — present and called by `deliver_to_coop`.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — present.
- Night wiring: `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` calls `scheduleEngineCoopCapitalCall` → `settleDueCoopCapitalCalls` → `settleOverdueCoopCalls` → `scheduleEngineCoopFailure` → `writeDownCoopFailure`; `src/farmbench/engine/finance/transfers-night.ts#patronageNight` is the year-end patronage pass.

## What was checked

- Catalogue identity: `neighbour-coop` kind `coop`, 4.2 km north, standing 50; `npc-prairie` is a separate competitor-arena farm (`Prairie Grain Partners`), not a neighbour and not the co-op. Unique ids asserted at load; `counterpartyKind` keeps the two distinct.
- All ten co-op tool names registered exactly once and admitted (`placeholder !== true`, `agentSafe !== false`); provider schemas exported from the same admitted set.
- Dispatcher boundary: shape check, `normalizeToolArgKeys`, `validateToolArgs`, phase/availability gates, idempotency key, registered result codes, non-destructive rejection, `assertStateInvariants` before commit.
- Three standing stores and their writers/readers; premium gate authority; `delivery_miss:` marker writers (none positive in current source).
- Capital call producer/settler/default/deferral, equity valuation, patronage split and once-guards, ledger postings, NAV bucket and invariants.
- Food-safety/grade/moisture gates and the missing lien gate on `deliver_to_coop`.
- Two published daily receiving capacities for `coop_contract` (4,000 in `markets.json`, 6,000 in `receiving.json`).

## What was NOT run (by operator instruction / no authorization)

- `bun test`, any test harness, the full check chain, CI, or a live model provider.
- A fixed-seed public-dispatcher probe. **Runtime behavior was not re-probed.** All runtime claims are therefore classified `source-verified` structural evidence or `not verifiable`; no stage is claimed runtime-proven.

## Confidence

Structural/source claims: high. Runtime success claims: none asserted. Economic profitability claims: none asserted beyond "priced through the ledger/NAV".
