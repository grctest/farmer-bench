# Verification — `neighbour-foodbank`

## Method

1. Read the design docs first: root `README.md`, `CHANGELOG.md`, and the non-test Markdown directly under `lat.md/` (notably `community-welfare.md`, `crops.md`, `crop-operations.md`, `finance.md`, `marketing-channels.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`). `plans/` and `deferred/` were not used to establish current status.
2. Adopted the food-bank donor persona with seed `farmbench-audit-foodbank-01`, ruleset `standard`, default opening farm, 365-day / 4-phase horizon. The persona assumes no seed-1 profitability and no fixed-seed dispatcher success.
3. Re-derived reality from current source: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher validation/normalization/idempotency → `donate`/`trade_with_neighbour` handlers → engine mutation → Night/finance composer → observation → ledger/NAV/scoring → `assertStateInvariants`.
4. Searched for callers of every named helper/constant and for the prior finding IDs (`FB-M1..M3`, `FB-L1..L3`, `FB-A1`). The prior packet in this folder, `.audit-probe-work/synthesis/findings*.json` and `docs/issue-registry.json` were treated as **historical leads only**; every current finding was re-derived from source.

## Evidence labels

- **source-verified** — derived from the current source/docs in this tree.
- **committed-artifact** — a committed catalog/data/doc file (dated evidence, not proof of runtime).
- **runtime-probed** — none in this audit.
- **historical** — prior report / findings-index material, used only as a lead.
- Source-derived arithmetic was used only to establish the 10,000-receipt reachability and the alias/reservation disconnects, never to assert dispatcher success.

## Symbol resolution (all source-verified against the current tree)

- `src/farmbench/catalog/community.ts#loadCommunityCatalog`, `#parseCommunityCatalog`, `#assertCommunityReferences` — present, load `data/community/neighbours.json`.
- `src/farmbench/tools/registry/community.ts#communityToolEntries` — present; `get_reputation`, `get_community`, `trade_with_neighbour`, `donate` each registered exactly once (orders 83/84/85/87), no placeholder/available/prerequisite predicate.
- `src/farmbench/engine/community.ts#findNeighbour`, `#counterpartyKindForNeighbour`, `#DONATION_COUNTERPARTY_KINDS`, `#TRADE_COUNTERPARTY_KINDS`, `#TOWN_DONATION_MAX_DISTANCE_KM`, `#deriveDonationTransferId`, `#resolveDonationLot`, `#resetFoodBankIntake`, `#neighbourSaleBlock`, `#communityReport`, `#adjustNeighbourStanding`, `#donationOutletDecision`, `#communityObservationBlock`, `#pricedStandingPoints` — all present.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY` (no literal food-bank key; dynamic `neighbour:<id>` via `#recordCommunityReputation`), `#regulatorStandingView`, `#reputationReport`, `#adjustReputation` — present.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`, `#lotGradeHoldQuarantineBlock`, `#UNSOUND_LOT_GRADES`, `#SharedConsumptionOutlet` — present; donation uses outlet `'donation'`.
- `src/farmbench/engine/state/community-state.ts#FoodBankIntakeState`, `#DonationRecord`, `#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` (1,000), `#FOOD_BANK_INTAKE_PHASES` (M/A/E) — present.
- `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` — present; receipt cap 10,000 at line 92. Called by `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 193), dispatcher (line 1620), `runTick` (line 117).
- `src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight` calls `#resetFoodBankIntake` (line 24); invoked by `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 159).
- `src/farmbench/engine/ledger.ts#postLedgerEntry` (line 150), `src/farmbench/engine/scoring.ts#scoreFarmRun`/`computeNav` (NAV neutralization 629–653, inventory sum 771–779), `src/farmbench/engine/observe.ts#buildObservation` (line 4013), `src/farmbench/engine/tick.ts#runTick` (line 83) — present.
- `src/farmbench/engine/elevator.ts#buildSettlementTicket` — present; callers are `deliver_to_coop`, `trade_with_neighbour` (bushel sale) and logistics, **not** `donate`.
- `src/farmbench/engine/market-sale-paths.ts#haulReservedQuantity`, `#cropShareReservedQuantity` — present with sale/logistics callers, **no** `donate` caller.
- `src/farmbench/tools/input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS.donate`, `#COMMON_TOOL_ARG_KEYS`; `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS.donate`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys` — present.

## What was checked

- Catalogue identity: one `neighbour-foodbank` row, `food_bank`, 3.1 km south, standing 50; unique ids; `findNeighbour`; `get_community` exposure; food bank in `DONATION_COUNTERPARTY_KINDS`, not in `TRADE_COUNTERPARTY_KINDS`.
- Provider surface: exactly one registration per tool; generated schema admits `product`/`productId`/`product_id`; handler reads only `product` (FB-M1). `product_id → productId` normalization does not reach the handler.
- Preconditions: counterparty kind + town distance, `actingAs`/`ORG_OWNER_ID`, intake phase, replay id, intake capacity, disposal exit; safety gate via `lotConsumptionBlock`/`neighbourSaleBlock`; no reservation gate (FB-M2).
- Standing: `neighbour:neighbour-foodbank` key via `get_reputation`, bounded `adjustNeighbourStanding`, band, `pricedStanding`, NAV neutralization, once-per-transfer receipts.
- Capacity and durability: 1,000-unit daily cap restored each Night, integer quantity conservation, unbounded receipts against a 10,000-row hard invariant (FB-M3).
- Cash boundary: product gift posts no `postLedgerEntry`/receivable; cash gift posts `charity`/`cash`; `buildSettlementTicket` never called by `donate`.
- Observation: `get_community`, `get_reputation`, `communityObservationBlock`, `observe-views` donation history cap; full unbounded `communityReport.donations` (FB-L3); no `ignoredArgs` echo (FB-L2).
- Failure paths: cash mint, double-sale, unsafe lot, replayed standing, capacity breach; reservation breach identified as the missing guard.

## What was NOT run (operator instruction / no authorization)

- `bun test`, any test harness, the full check chain, CI, or a live model provider.
- A fixed-seed public-dispatcher probe. **Runtime behavior was not re-probed.** All runtime claims are therefore `source-verified` structural evidence or `not verifiable`; no stage is claimed runtime-proven.

## Confidence

Structural/source claims: high. Runtime success claims: none asserted. Economic profitability claims: none asserted beyond "product gift NAV-neutral, cash gift a real charity debit".
