# Verification record — elevator-matrix farmer (v6)

## Evidence context

seed `1` (reference; **not re-probed**) · rulesetId `realism_v1` · opening scenario `standard` (`configId: 'standard'`) · horizon 365 days / 1,460 ticks.

## Operator constraints honoured

- **No tests or test commands** were run (`bun test`, `npm test`, harnesses, `reference:check`, CI) — none.
- **No fixed-seed dispatcher probe** was run. The prompt permits one only with explicit operator authorization; none was given. All dispatch/schema claims are static derivations from source, corroborated by dated `docs/reference/tools/*.json` shards that were already in the working tree.
- **No subagents / nested helpers** were spawned.
- **No live model provider / LLM API** was invoked.
- **No source, test, catalog, config, or `lat.md/` file was modified.** Only the ten markdown files in this report folder were written.

## Evidence classes used

| Class | Used for | Confidence |
|---|---|---|
| `source-verified` | Every finding: registry/dispatcher path, handler bodies, engine mutations, Night order, invariants, scoring | Primary — derived from current files/symbols |
| `committed-artifact` | `docs/reference/tools/logistics.json` and `docs/reference/tools/markets.json` (working-tree regenerated) showing the narrowed provider schemas | Corroborating only; dated, not proof of today's runtime |
| `historical` | Prior `agent-sales-readiness-v2/30-elevator-settlement-ticket-farmer` and `33-elevator-buyer-ranking-farmer` findings, prompt V30 notes | Leads only; every status re-derived |
| `runtime-probed` | **none** | Not attempted |

A source-only audit can prove an impossibility (a required argument is absent from the closed schema; an NPC booking total equals capacity) but cannot prove a dispatcher path succeeds. No claim of 365-day success is made.

## What was verified

1. **Registration and uniqueness** — `TOOL_REGISTRY` built once (`registry.ts:844`), duplicate names throw at construction (908-917). `providerVisibleTools` (968) and `exportToolSchemas` (1157) share the admitted set. All seven orientation tools plus `get_market_standing`/`get_reputation` are registered once with phase `*` or the expected phase.
2. **Schema authority** — `fallbackInputSchema` (435) → `readToolArgKeys` (346) for reads and `mutationToolArgKeys` (392) for mutations; read dispatch validation uses `aliasExpandedSchema(inputSchema)` (882), mutation dispatch uses `validationSchemaFor(domain, true)` (638-653). `normalizeToolArgKeys` (`registry-types.ts:354`) mirrors snake→camel id aliases, `lot_id`→`inventoryLotId`, and bare `quantity`→`quantityKg`/`quantityL`. `validateToolArgs` (`tool-validation.ts:252`) then compiles the closed schema with the shared Ajv instance.
3. **Dispatcher path** — `invokeToolCore` (`dispatcher.ts:1084`) checks round budget, tool admission, phase, args shape/size, `normalizeToolArgKeys`, `validateToolArgs`, then invokes the handler and commits the replacement state.
4. **Ranking** — `rankHaulDestinations` (`logistics.ts:432-526`) → `elevatorBuyerAlternatives` (`elevator.ts:612-693`); catalog crop/channel eligibility, certification/capacity gate, moisture disposition, catalog-midpoint drying, freight, NPC occupancy share and queue/idle cost traced. Moisture discount is reported but not deducted (658-660).
5. **Booking / haul** — `schedule_delivery` (1304-1400), `scheduleHaulBooking` (593-787), `haul_load` (952-1293), `withFarmSlotReservation` (300-321), `activateOperationWorkOrder` wiring, freight ledger posting (1230-1256), booking consumption (1146-1168).
6. **Haul completion** — `crop-completion.ts:1799-1800` → `crop-haul.ts#applyHaulWorkOrder:463+`; handling fee, deterministic received lot, provenance carry, booking removal, and the `elevator: { tickets }` overwrite at 684-686.
7. **Settlement** — `settle_elevator` (1412-2164) gate order, replay guard, drying/shrink, bin mixing, inspection, mycotoxin, grade, malting/certification, `settledLotPriceCents`, `applyReputationTermsToSettlement`, ticket build, cash reconciliation, receipt persistence, and `ignoredArgs`.
8. **Spot path** — `sellSpotToolEntries` (`markets-tool-sell-spot.ts:124-987`) `hasDeliveryInfrastructure` bypass, standing application, catalog drying/shrink, grade cap, mycotoxin, anti-mint clamp through `sellSpotLot`.
9. **Reputation** — `buyer-standing.ts#getBuyerStanding` (153-214), `reputation.ts#reputationPriceMultiplier/TermsMultiplier/recordSaleReputation`, `reputationBand` with `REPUTATION_TRUSTED_MIN_SCORE = 85`.
10. **Missed windows / Night** — `market-system.ts#createMarketSystem` Night order (549-557), `applyDeliveryWindowMisses` (1023-1117), `deliveryMissKey` writers (none), `absoluteCropDay` year arithmetic, `ELEVATOR_QUEUE` notice gate (776-791).
11. **Observation** — `boundSalesSlices` (`observe-views-slices.ts:82-92`) prune order and budget; `get_market_standing`, `get_reputation` payloads.
12. **Durability / scoring** — `state/invariants.ts#assertElevatorSettlements` (761-788) only validates surviving records; `computeNav` (`scoring.ts:1032`), `scoreFarmRun` (1291).

## What was not verified

- Any runtime behavior of `get_elevator_matrix`, `schedule_delivery`, `haul_load`, `sell_spot`, or `settle_elevator` on seed 1 — no dispatcher probe.
- Whether `boundSalesSlices` actually returns `undefined` on the default opening (only the possibility is source-derived).
- The one-cent reconciliation reproducibility across moisture levels (prior runtime probe, not re-run).
- 365-day persona profitability, a repeatable second load, or terminal NAV for this strategy.
- Whether the dated `docs/reference/tools/*.json` shards are byte-identical to a fresh `exportToolSchemas()` call today; they were used only to corroborate the static `readToolArgKeys`/`mutationToolArgKeys` derivation.

## Source trace index

| Concern | Symbol(s) | File | Verified result |
|---|---|---|---|
| Registry assembly | `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState` | `tools/registry.ts:844, 968, 1157, 1054` | one registry, uniqueness asserted, no availability predicate on the elevator tools |
| Schema narrowing | `readToolArgKeys`, `mutationToolArgKeys`, `fallbackInputSchema`, `VALIDATION_ARG_KEYS` | `tools/registry.ts:346, 392, 435, 638` | root cause of C1/C2/H3 |
| Argument normalization | `normalizeToolArgKeys`, `TOOL_ARG_ALIASES` | `tools/registry-types.ts:354, 270` | snake→camel id mirroring; no `bushels`↔`quantityBu` alias |
| Dispatch validation | `validateToolArgs`, `unsupportedToolArgs` | `runner/tool-validation.ts:252, 134` | closed schemas enforced before handlers |
| Dispatcher | `invokeToolCore` | `runner/dispatcher.ts:1084-1381` | phase/admission/validation gates confirmed |
| Ranking | `rankHaulDestinations`, `deriveBuyerTerms`, `engineBuyerTermsOverrides`, `bookedDeliveryBu`, `competitorQueueBuForDay`, `remainingReceivingBu` | `tools/registry/logistics.ts:432, 355, 324, 529, 283, 151` | H3, H5, M4, L3 |
| Rank arithmetic | `elevatorBuyerAlternatives`, `destinationRealizedPriceCents`, `elevatorMoistureDisposition`, `elevatorDryingFeeCents` | `engine/elevator.ts:612, 1270, 384, 206` | M2, L7 |
| Booking | `schedule_delivery`, `scheduleHaulBooking`, `withFarmSlotReservation`, `nextDeliveryId` | `tools/registry/logistics.ts:1304, 593, 300, 576` | C1, C3, M10, L4 |
| Haul completion | `applyHaulWorkOrder`, `applyCropWorkOrderCompletion` | `engine/crop-haul.ts:463`, `engine/crop-completion.ts:1799` | M1 |
| Settlement | `settle_elevator`, `buildSettlementTicket`, `settlementCashReconciliation`, `elevatorSettlementTicketId`, `persistElevatorSettlement` | `tools/registry/logistics.ts:1412`, `engine/elevator.ts:922, 1197, 1215, 1237` | H1, M1, M3, L5 |
| Spot path | `sellSpotToolEntries`, `hasDeliveryInfrastructure`, `sellSpotLot`, `IGNORED_SALE_PRICE_ARGS` | `tools/registry/markets-tool-sell-spot.ts:124, 86`, `engine/markets.ts:932, 221` | C2, H2, M8, L2 |
| Standing | `getBuyerStanding`, `recordBuyerSale`, `reputationPriceMultiplier`, `reputationTermsMultiplier` | `engine/buyer-standing.ts:153, 243`, `engine/reputation.ts:103, 109` | H1, M4, M5 |
| Delivery misses | `createMarketSystem`, `applyDeliveryWindowMisses`, `deliveryMissKey`, `absoluteCropDay` | `engine/market-system.ts:433, 1023, 1004`, `engine/elevator.ts:132` | M5, L8, L9 |
| NPC arena | `elevatorSlots`, `competitorBookedUnits`, `advanceCompetitorArenaState` | `engine/competitor-arena.ts:110, 34, 266` | C3 |
| Observation | `boundSalesSlices`, `get_market_standing`, `get_reputation` | `engine/observe-views-slices.ts:82`, `tools/registry/market-channels.ts:442`, `tools/registry/community.ts:423` | M6 |
| Scoring / invariants | `computeNav`, `scoreFarmRun`, `assertElevatorSettlements` | `engine/scoring.ts:1032, 1291`, `engine/state/invariants.ts:761` | M1 durability gap not caught |

## Bottom line

Source evidence establishes three Critical and four High defects that block or materially distort the elevator-matrix persona's end-to-end loop through the public tool surface. It does **not** establish runtime success, persona profitability, or a second repeatable season. The overall verdict is **Partially functional**, with economics **Not verifiable**.
