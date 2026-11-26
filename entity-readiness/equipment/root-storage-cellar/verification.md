# Verification — ventilated root cellar

## What was verified

Full source-first trace for each of the 12 stage-3 entities: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation/alert → ledger/scoring/NAV → `assertStateInvariants`. Callers of every named helper were enumerated; unwired helpers, advisory-only catalog values and missing settings were treated as findings, not assumed loops.

## What was NOT verified

- **No dispatcher probe / CLI run / provider call.** Not authorized. Runtime behavior is **not re-probed**.
- **No `bun test`, no full `check` chain, no live provider.** Only read-only source/committed-artifact inspection.
- **No committed root-specific 365-day baseline** was produced or found; the published reference is seed-specific and non-root.
- Evidence labels used: **source-verified** (all current-code claims), **committed-artifact** (tests, reference baseline, prior audit files), **historical** (prior finding IDs/probes only), **runtime-probed** (none).

## Seven-gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Identity/acquisition | Partial (RSC-01) | Partial (phase-only; no hidden state) | Pass (dispatcher direct) | Partial (RSC-02/03) | Pass | Pass | Partial |
| 2 Capability/compatibility | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 3 Conditions | Pass | Pass | Pass | Partial (RSC-04/05) | Partial (RSC-10) | Pass | Partial |
| 4 Settings | Fail (no tool) | Fail | Fail | Fail | Fail | n/a | Fail |
| 5 Operation/capacity | Pass | Pass | Pass | Partial (RSC-06/08) | Partial | Pass | Partial |
| 6 Wear/breakdown | Pass | Partial (RSC-13 blocks repair recovery) | Pass (storm/flood) | Partial (RSC-05) | Pass | Pass | Partial |
| 7 Repair/parts | Partial (RSC-13) | Pass | Pass (dispatcher direct) | Pass | Pass | Pass | Partial (1-cent repair) |
| 8 Winter/storm | Pass | Pass | Partial (frost absent) | Partial (RSC-07) | Pass | Pass | Partial |
| 9 Crop interaction | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 10 Resale/NAV | Fail (no sell action) | Fail | Fail | Partial (NAV only) | Pass | Partial | Partial |
| 11 Failure/recovery | Partial (RSC-01/13) | Pass | Pass | Partial (RSC-05/07) | Partial | Pass | Partial |
| 12 Profit/repeat | Partial | Pass | Pass | Partial | Partial | Pass | Partial (economic not verifiable) |

Gate definitions follow prompt §3: a "Fully functional" stage requires all applicable gates. No stage was graded fully on economics because no runtime or root-specific profitability evidence exists.

## Helper / caller checks

| Helper | Live caller? | Result |
|---|---|---|
| `build_root_storage` | yes (tool) | schema-incomplete (RSC-01) |
| `findOrCreateRootStructure` | yes (`store_root_crop`) | unfunded second ID space (RSC-03) |
| `storageCapacityAvailable` | yes (grain paths) | live |
| `storageOverflowBu` | **no** | published helper only (RSC-08) |
| `advanceWetHoldingClocks` | yes (`market-system.ts:233`) | live, grain wet-holding clocks |
| `advanceStoredCropQuality` | yes (`agronomy.ts:1365`) | live, but settings-blind; second writer exists (RSC-06) |
| `grainGradeAfterStorageDays` | yes (non-root branch) | live |
| `regradedRootGrade` / `isRootWeightLot` | yes (quality/sale math) | live |
| `rootAwareSaleRedirect` | **no** | published helper only (RSC-12) |
| `failedStorageSpoilageFactor` | yes (`market-system.ts:308`) | live but excludes root cellar (RSC-05) |
| `applyStructureWeatherDamage` | yes (`events.ts:610`) | live on all structures |
| `protectAssetsFromFlood` | yes (`infrastructure.ts:556`) | live |
| `resaleValueAtCondition` / `auctionRealisedGrossCents` | yes (machines only) | no structure sell path (RSC-09) |
| `safeStorageMoisture` / `aerationEquilibriumMoisturePct` | yes (grain storage/estimate) | grain-only; no root use |
| `assertStateInvariants` | yes (`tick.ts:103`, `facade.ts:187/247/309`) | live |

## Duplicate-registration and schema-parity checks

- `build_root_storage` appears as a tool definition exactly once (`tools/registry/operations.ts:381`); `store_root_crop` once (`storage.ts:1330`); `repair_structure` once (`machinery-repair.ts:300`); `protect_flood_assets` once (`infrastructure.ts:540`). No placeholder/shadow registrations for these names; `TOOL_BY_NAME` construction throws on duplicates (`registry.ts:432-441`).
- Exported `inputSchema` is closed (`additionalProperties:false`) while dispatch `validationInputSchema` is open for these generated tools (`registry.ts:220-240,243-256`). This parity gap is the root cause of RSC-01 and RSC-13.
- No caller-controlled price reaches settlement: `sell_spot` rejects caller price args (`markets-tool-sell-spot.ts:123-135`); `settledLotPriceCents` caps payable at the graded market quote (`market-sale-paths.ts:108-182`). Build cost is the remaining caller-controlled economic input (RSC-02).

## Invariant / horizon checks

- 10–14 day cure and 7–14 day hold / 10–30 day clamp windows fit inside a 365-day year, so no horizon impossibility is claimed. They are simply not consumed as timers (RSC-04, F24-01).
- Root quantity shrink uses `Math.round` (`crop-quality.ts:503`) and `binSpoilageLossByUnit` guards safe bounds (`storage-logistics.ts:655-676`); no fractional-cwt crash path was found.
- `assertStorageAssignments` enforces `structure.capacityUnit === lot.unit` and `occupied ≤ capacity` on every tick and persisted read (`invariants.ts:370-440`), so a grain lot cannot enter a root cellar to bypass root decay.
- No double-sale path found: `sellSpotLot`/`consumeInventoryQuantity` remove the settled lot and `sell_spot` targets the chosen `lotId`.

## Conclusion

**Overall: Partially functional. Technical support: Partially functional. Economic result: Not verifiable.** All material claims are source-verified; no runtime success is asserted. Counts: Critical 0, High 7, Medium 5, Low 1.
