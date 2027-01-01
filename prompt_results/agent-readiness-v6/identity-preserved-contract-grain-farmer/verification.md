# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No dispatcher run, tick loop, live model provider or `bun test` was executed. Evidence class: `source-verified` for everything below.

Evidence provenance: seed `static-audit-2026-12-28` (opening-state/catalog import only), rulesetId `realism_v1`, opening scenario canonical default (`configId: standard`), 365-day horizon. A fixed-seed 365-day dispatcher probe was not authorised and not performed; runtime behaviour is **not re-probed**.

## Source symbol anchors (prompt §4)

Counts are identifier occurrences across `src/farmbench` (declaration excluded from "outside" where noted). Every anchor exists and has at least one live reference.

| Anchor | File | Present | Live callers |
|---|---|---|---|
| `specialtyMarketToolEntries` | `tools/registry/markets-specialty.ts` | yes | spread into registry (3 refs) |
| `marketsToolEntries` | `tools/registry/markets.ts` | yes | spread into registry (3) |
| `inputsToolEntries` | `tools/registry/inputs.ts` | yes | spread (3) |
| `fieldWorkToolEntries` | `tools/registry/field-work.ts` | yes | spread (3) |
| `sprayerHygieneToolEntries` | `tools/registry/sprayer-hygiene.ts` | yes | spread (3) |
| `fallbackArgKeysFor` | `tools/input-schema-fallbacks.ts` | yes | registry schema builders (7) |
| `specialtyIdentityGates` | `engine/specialty-contracts.ts` | yes | sample_lot, settle, Night limit gate (6) |
| `identityPreservedSettlementCents` | `engine/specialty-contracts.ts` | yes | settle_specialty_contract (6) |
| `maltingBarleySettlementCents` | `engine/specialty-contracts.ts` | yes | settle_specialty_contract, settle_elevator (8) |
| `cleanoutEvidenceStatus` | `engine/specialty-contracts.ts` | yes | identity gates, deriveIdentityRecord, sample response (5) |
| `stewardshipAudit` | `engine/specialty-contracts.ts` | yes | settle, sample, order input, relicense (10) |
| `cleanoutComplete` | `engine/specialty-contracts.ts` | yes | only `specialtyIdentityGates` (5) |
| `ipPremiumCents` | `engine/specialty-contracts.ts` | yes | only `identityPreservedSettlementCents` (5) |
| `failedLotPriceCents` | `engine/specialty-contracts.ts` | yes | `identityPreservedSettlementCents`, canola diversion (7) |
| `refugeOrderGate` | `engine/input-market.ts` | yes | `order_input`, `placeInputOrder`, `seedOrderRefugeCheck` (5) |
| `seedOrderRefugeCheck` | `engine/input-market.ts` | yes | planting guard, `placeInputOrder` (4) |
| `deliverDueInputOrders` | `engine/input-market.ts` | yes | `createMarketSystem` Night (3) |
| `requireSeedInventoryForPlantOrder` | `engine/input-market.ts` | yes | planting, consume, observation (6) |
| `createPlantingWorkOrder` | `tools/registry-work-order-planting.ts` | yes | `plant_field` handler (5) |
| `programmeIdForContract` | `engine/specialty-contracts.ts` | yes | planting, activation (6) |
| `seedSkuGateMet` | `engine/specialty-contracts.ts` | yes | planting, activation, identity gates (7) |
| `barleyProteinPctFromNitrogen` | `engine/crop-nutrients.ts` | yes | fertilizer completion, harvest settlement, guidance (10) |
| `maltingBarleyQuality` | `engine/crop-quality.ts` | yes | harvest settlement, malting claim (9) |
| `applyCropWorkOrderCompletion` | `engine/crop-completion.ts` | yes | scheduler completion (12) |
| `createSprayWorkOrder` | `tools/registry-work-orders.ts` | yes | `spray_field` handler (3) |
| `applySprayWorkOrder` | `engine/crop-operations.ts` | yes | completion (5) |
| `signForwardContract` | `engine/marketing-contracts.ts` | yes | sign_marketing_contract (6) |
| `settleDueForwardContracts` | `engine/marketing-contracts.ts` | yes | market Night (7) |
| `settledLotPriceCents` | `engine/market-sale-paths.ts` | yes | 32 refs incl. specialty/elevator/spot |
| `gradeDiscountFromPriceCents` | `engine/market-sale-paths.ts` | yes | 5 refs |
| `sellSpotLot` | `engine/markets.ts` | yes | 35 refs |
| `cropSaleRedirectFor` | `tools/registry/market-sale-redirect.ts` | yes | redirect tool (3) |
| `lienSaleGuard` | `engine/lender.ts` | yes | 41 refs |
| `applyDeliveryWindowMisses` | `engine/market-system.ts` | yes | market Night (3) |
| `buildObservation` | `engine/observe.ts` | yes | 17 refs |
| `noticeEnablingTool` | `engine/observe-alerts.ts` | yes | 11 refs |
| `assertStateInvariants` | `engine/state/invariants.ts` | yes | 29 refs |
| `computeNav` | `engine/scoring.ts` | yes | 42 refs |
| `scoreFarmRun` | `engine/scoring.ts` | yes | 27 refs |
| `TOOL_REGISTRY` | `tools/registry.ts` | yes | 13 refs |
| `providerVisibleTools` | `tools/registry.ts` | yes | 10 refs |
| `exportToolSchemas` | `tools/registry.ts` | yes | 13 refs |
| `availableToolsForState` | `tools/registry.ts` | yes | 3 refs |
| `validateToolArgs` | `runner/tool-validation.ts` | yes | 3 refs |
| `normalizeToolArgKeys` | `tools/registry-types.ts` | yes | 8 refs |
| `invokeTool` | `runner/dispatcher.ts` | yes | 40 refs |
| `publishedTestWeightBandForCrop` | `engine/crop-quality.ts` | yes | 3 refs |
| `hasWarehouseReceipt` | `engine/lender.ts` | yes | 8 refs |
| `specialtyContractDeadlines` | `tools/registry/markets-specialty.ts` | yes | **0 external refs** — F25-13 |

## Dead / helper-only checks requested by the prompt

| Helper | Live caller? | Result |
|---|---|---|
| `cleanoutComplete` | yes, inside `specialtyIdentityGates` | not a dead helper, but the gate it feeds is unsatisfiable (F25-02) |
| `ipPremiumCents` | yes, inside `identityPreservedSettlementCents` | live through settlement |
| `failedLotPriceCents` | yes, in settlement + canola feed diversion | live |
| `specialtyContractDeadlines` | **no** | dead duplicate of `namedDeadlines` (F25-13); F25-01 fix is live in `namedDeadlines` |
| `maltingBarleySettlementCents` (logistics) | yes, in `settle_elevator` | live; bypasses identity gates (F25-05) |

## Registry / schema availability check (read-only module import)

`createRun({ seed: 'static-audit-2026-12-28' })` → `configId: standard`, `rulesetId: realism_v1`, opening fleet includes `planter_8row`, `combine_class7`, `sprayer_pull_60ft`, one 40-acre field `F-001`.

All of the following are present in `providerVisibleTools()` and in `availableToolsForState(state, 'morning')`:

`plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `order_input`, `relicense_seed`, `manage_sprayer`, `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation`, `settle_specialty_contract`, `get_specialty_terms`, `get_malting_n_guidance`, `get_input_market`, `get_field_status`, `get_crop_guide`, `get_profit_levers`.

At night, `harvest_field` and the read tools remain available (`plant_field` also, phase `*`); the `M/A/E` mutation tools are correctly phase-gated.

### Key provider-schema findings (from `exportToolSchemas`)

| Tool | Required args expressible? | Notes |
|---|---|---|
| `order_input` | product, quantity, variety, savedSeed/traitLicensed/purity, refuge_acres, refuge_total_acres, total_acres, delivery_day | refuge aliases are present |
| `sign_specialty_contract` | programme, programme_id, delivery_day, delivery_slot/slot, price_basis, quantity, contract_id | `quantity` present |
| `file_specialty_document` | contract_id, document/doc/documentId | present |
| `sample_lot` | lot_id, contract_id, programmeId, contractKind | present (also the F25-03 vector) |
| `record_isolation` | field_id, lot_id, distanceM/distance, neighbouringCrop | present |
| `settle_specialty_contract` | lot_id, contract_id, quantity, diversion, discountCents, buyer, deliverySlot, malting flags | present; caller price keys are also accepted and echoed |
| `get_malting_n_guidance` | lot_id, seed_lot_id, ... | **`field_id` absent** — F25-11 |
| `get_specialty_terms` | action, programme, programme_id | `programmeId` canonicalised to `programme_id`/`programme`; expressible |

## lat.md references consulted

`lat.md/compliance-trade.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`. All resolved; no `plans/` or `deferred/` documents were read.

## What is not verified

- No fixed-seed 365-day dispatcher run, no Night pass, no seed-1 or generic reference-farm profitability claim.
- No live model provider.
- The `createRun`/schema import is a static catalog inspection, not a settlement probe; every behaviour claim above rests on reading the handler and engine path, not on observing a committed run.
- Terminal NAV/profit numbers in [07-profit.md](07-profit.md) are source-derived illustrations from catalog constants, not run output.

---

# Post-remediation verification (2026-12-31)

All commands were run from `/workspace/farmer-bench` with `timeout 180` on targeted files only. No full suite, directory-wide type check, build, benchmark or golden regeneration was run.

| Command | Result |
|---|---|
| `bunx biome check src/farmbench/engine/specialty-identity.ts src/farmbench/engine/specialty-contracts.ts src/farmbench/engine/crop-completion.ts src/farmbench/engine/market-system.ts src/farmbench/engine/input-market.ts src/farmbench/engine/profit-opportunities.ts src/farmbench/tools/registry/markets-specialty.ts src/farmbench/tools/registry/logistics.ts src/farmbench/tools/registry/inputs.ts tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts tests/unit/engine/ip-identity-preserved-settlement.test.ts` | exit 0 (warnings only, no errors) |
| `bun test tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/engine/ip-identity-preserved-settlement.test.ts` | 18 pass / 0 fail |
| `bun test tests/unit/engine/ip-identity-state-gates.test.ts tests/unit/engine/wave2-input-relicense.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/engine/enh-malting-contract.test.ts tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` | 19 pass / 0 fail |
| `bun test tests/unit/engine/specialty-settle-input.test.ts tests/unit/tool-schema-parity.test.ts` | 16 pass / 1 fail — unrelated pre-existing `sell_spot.basis_cents_per_bu` parity failure (not touched by this pass) |
| `bun test tests/unit/w4-inputs.test.ts tests/unit/engine/malting-barley-readiness.test.ts` | 24 pass / 2 fail — both failures are unrelated (`sell_direct selects the named lot` NO_CONTRACT and `place_limit_order parks a resting order` VALIDATION_ERROR), outside the F25 scope |
| `bun test tests/unit/engine/planting-establishment.test.ts tests/unit/engine/specialty-input-depth.test.ts` | 18 pass / 5 fail; all 5 are pre-existing failures outside the F25 scope (planting clock-invariant fixture / warning-projection tests), while the saved-seed ordering fixture now passes the order step |
| `bun test tests/unit/engine/planting-establishment.test.ts -t "late planting with bin-run"` | 0 pass / 1 fail at the test's clock-invariant fixture (`state clock tick/day/phase dimensions disagree`), after the saved-seed order step succeeded |

## What this pass verifies

- F25-02 cleanout chain: planter + combine `clean_implement` produces `cleanoutHoursLogged === 4`, gates `allMet`, and `settle_specialty_contract` returns `OK` and posts cash (`ip-identity-preserved-settlement.test.ts`).
- F25-03: `sample_lot` refuses an unanchored programme; a contract-less identity lot refuses settlement.
- F25-04 refuge: `w4-inputs.test.ts` refuge suite passes with the published `refuge_record` programmes.
- F25-05: elevator malting premium requires a signed, document-complete, open-window contract whose `specialtyIdentityGates` pass; the negative case returns grade price without premium; the positive path remains covered by `malting-barley-readiness.test.ts`.
- F25-06: `hasOpenContractForCrop` returns true for a signed malting-barley contract and false for an uncovered crop.
- F25-07: `relicense_seed` clears `stewardshipAuditPassed`, sets `traitLicensed: true`, and the fine is charged once.
- F25-08: year-aware delivery window and grace; stale test corrected.
- F25-09 / F25-12: signed contracts produce a once-keyed miss notice/cash penalty/standing hit; no `SPEC-DELIVERY` scheduled row is created or left after settlement.
- F25-10: saved-seed dealer-grade purity and trait licence attestations are rejected; engine mint forces saved defaults.
- F25-11: provider schema for `get_malting_n_guidance` exposes the field id.
- F25-13 / F25-14 / F25-15: live engine deadline helper, live profit-lever seams, and malting `settlementCents` verified by the existing IP/malting suites.
- F25-16: `cancel_specialty_contract` withdraws the contract idempotently.
- F25-17: fractional non-processed settlement quantity returns `VALIDATION_ERROR` with no inventory/cash mutation.

## Remaining unverified

- No fixed-seed 365-day dispatcher run was performed in this pass.
- No full-repo type check/build was run (out of scope per instructions).
- The failures listed above in unrelated areas were left untouched per the scope rule.


