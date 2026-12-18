# Stage 2 — Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

**Verdict:** Pass, with Medium finding PROC-M1 (per-processor reputation keys are read but never seeded/written). Evidence class: source-verified.

## Discovery and interaction (section-3 stage 2)

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Agent can discover the stakeholder | `get_reputation` (`community.ts:423–485`) returns `reputationReport(state)` including the `processor` record and band; observation `buyerTerms.processorReputationScore` (`observe-views.ts:2030`) | source-verified |
| Additional discovery surfaces | `get_market_standing` (`market-channels.ts:442–460`), `get_processor_queue` (`markets.ts:2083–2093` → `registry-livestock-depth.ts#manageProcessorQueue` 98–137 publishing capacity, remaining slots and basis) | source-verified |
| Documented interaction is a public tool | `send_to_processing` (`markets.ts:1415–1422`), phase `M/A/E` | source-verified |
| Interaction is livestock-domain gated, and opening state has livestock | `registry.ts#LIVESTOCK_ONLY_TOOLS` (1041–1051); `scenario.ts#LIVESTOCK` H-001 layer ×60 (223–237) | source-verified |

## Reachability evidence matrix

| Gate input | Evidence | Class |
|---|---|---|
| Domain prerequisite | `hasDomain(state,'livestock')` true at opening (`scenario.ts#LIVESTOCK`) → `send_to_processing` advertised | source-verified |
| Phase lock | `phase:'M/A/E'`; `toolsForPhase`/`isToolAvailableInPhase` (`registry.ts#TOOLS_BY_PHASE`, `registry-types.ts#isToolAvailableInPhase`) | source-verified |
| Cash / inventory / head | Handler validates `headCount` safe-integer >0 (`markets.ts:1443–1450`) and resolves a real herd (`1469–1478`, `UNKNOWN_HERD`); opening herd has 60 head | source-verified |
| Welfare floor reachable | `processorDeliveryAcceptance` gates on `welfareScore >= DELIVERY_WELFARE_FLOOR` (`livestock-processing.ts#processorDeliveryAcceptance` 966–975, floor `livestock-constants.ts#WELFARE_MINIMUM_STANDARD = 50`); `herdWelfare` (`livestock-welfare.ts#herdWelfare` 93–205) for the opening healthy layer computes ~80 from published components — source-derived, not re-probed | source-verified (arithmetic) |
| Capacity reachable | `processorCapacityForState` / `processorBookedHead` / `withProcessorSlotBooking` (`livestock-processing.ts:192–243`); per-processor slot ledger key `processor:<id>:<year>-<day>`; opening ledger empty → capacity free | source-verified |
| No caller-forged standing | `send_to_processing` derives `processorId` from `context.catalog.markets.processors[0].id` (`markets.ts:1426`), never from arguments; price/terms come from `getBuyerStanding(state, key)` (1428); no argument supplies a score or band | source-verified |
| Standing is not blacklisted at opening | `COUNTERPARTY.processor` seeded at 50 (`scenario.ts:811–815`); `reputationBand(50) = 'neutral'` (`reputation.ts#reputationBand` 93–100); `buyerStandingBlock` returns null (`buyer-standing.ts:222–235`) | source-verified |
| Requested pickup day | `pickupDay` defaulted to `clock.day + Math.max(1, Math.round(14 / termsMultiplier))` (`markets.ts:1437–1455`); validated `>= clock.day` | source-verified |

## Hidden-state caveat — PROC-M1 (Medium)

`send_to_processing` reads standing through `processorReputationKey(processorId)` = `processor:prairie_processing` (`markets.ts:1427–1428`), and observation does the same (`observe-views.ts:2016–2019`). `buyer-standing.ts#standingKeyForBuyer` (62–79) forwards any `processor:<id>` key to `resolveProcessorReputationKey`. But:

- `scenario.ts#buildStartingState` seeds only `Object.values(COUNTERPARTY)` + landlord + neighbour keys (811–815), **not** the catalog `reputation_key` values.
- `reputation.ts#recordProcessorStanding` (307–337) is called with no `processorId` at both live writers: `markets.ts#recordWelfareReputation` call (1915–1919) and `programs.ts` ecosystem clawback (1812–1816). The per-id branch is only exercised by tests (`tests/unit/engine/enh-slice-17b.test.ts`).
- `reputation.ts#resolveProcessorReputationKey` (345–354) silently falls back to base `processor` whenever the per-id record is absent.

Consequence: `prairie_processing` and `county_lockup` — which carry distinct slot-ledger keys (`livestock-processing.ts#processorSlotLedgerKey` 179–185) — share one reputation standing. The read path exists; the seed/writer path does not. This is a partial mechanic with hidden state, not a core-loop blocker.

## Complete trace

- **Public tool/action:** `send_to_processing` (`process`); enabling reads `get_processor_queue`, `get_market_standing`, `get_reputation`.
- **Exact schema:** as in `01-exposed.md`.
- **Registration/availability:** one entry, `markets` domain, `M/A/E`, livestock-domain gate.
- **Handler / engine mutation:** `markets.ts:1424` → head removal, receivable, welfare write (stages 3–4).
- **Scheduler/Night caller:** `market-system.ts:549–550` Night `settleDueProcessing`.
- **Persisted state / invariants:** `state.reputation.counterparties`, `extendedSystems.processorSlotLedger`, `scheduled` item; `assertReputation` each tick.
- **Observation / alert:** `observe-views.ts#buildSalesObservationSlices` `buyerTerms`.
- **Ledger/NAV:** receivable → cash on pickup day; NAV via `scoring.ts#computeDetailedNav` receivables.
- **Evidence class:** source-verified.

## Assessment

Pass: a correct agent at the documented opening can discover `processor`, satisfy the domain/phase/cash/inventory/welfare/capacity gates, and invoke the documented interaction. PROC-M1 is carried forward — it does not block reachability of the base-standing loop, but it makes the advertised per-processor identity incomplete.
