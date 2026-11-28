# Verification — `grain_header_20ft` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/` design docs. No `bun test`, no full check chain, no live model provider, no dispatcher probe. Every material claim below is labelled by evidence class. Source-derived arithmetic can prove an impossibility; it cannot prove a dispatcher path succeeds.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Catalog entry unique, 6.1 m, six crops, three distinct prices | `catalog/equipment.ts#parseEquipmentCatalog:177`, duplicate-ID guard `:183-189`; `catalog/data/equipment.json:768-800` | source-verified + committed-artifact | PASS |
| Header mount/crop scope/switch enforced | `machinery.ts#checkMachineConfigure:701`, `#headerCoversCrop:797`, `HEADER_SWITCH_HOURS:636,777` | source-verified | PASS |
| Wear/hazard/grounding/fuel/repair-time live | `machinery.ts:232,266,578,1280,824`; callers in `machinery-system.ts`, `scheduler/capacity.ts`, `shop.ts:262` | source-verified | PASS |
| Condition-driven resale + auction | `machinery.ts#resaleValueAtCondition:400`, `#realisticResaleValueCents:477`, `#auctionRealisedGrossCents:1560`; `registry/machinery-auction.ts:186` | source-verified | PASS (cash basis differs from anchor — GH-04) |
| Loss priced to lot | `harvest.ts#combineLossFromSettings:248`, `#headerMismatchOutcome:347`; `machinery-system.ts#applyCombineLoss:1205` | source-verified | PASS |
| Bin/moisture gates | `storage-logistics.ts#storageCapacityAvailable:371`; `drying.ts#binEntryAllowed:1000`; `market-system.ts:302,386` | source-verified | PASS |
| Live callers for repair/storage | `machinery-repair.ts#repairToolEntries:41`; `registry.ts:94,168` | source-verified | PASS (slice alias — GH-05) |
| Storm/cold/flood | `infrastructure-assets.ts#applyStructureWeatherDamage:751`, `#protectAssetsFromFlood:1070`; `machinery-system.ts` cold pass | source-verified | PASS |
| Persistence and invariants | `tick.ts#runTick:80` → `assertStateInvariants` at `:103`; `observe.ts#buildObservation:2377`; `ledger.ts#postLedgerEntry:141`; `scoring.ts#scoreFarmRun:968` | source-verified | PASS |
| Tool plumbing | `registry.ts#TOOL_REGISTRY:578`, `#availableToolsForState:714`, `#providerVisibleTools:736`, `#exportToolSchemas:802`; `runner/dispatcher.ts#invokeTool:835`; `runner/tool-validation.ts#validateToolArgs:39` | source-verified | PASS |

## Evidence classes used
- **source-verified** — read from current `src/` during this audit (all stage mechanics above).
- **committed-artifact** — `catalog/data/equipment.json` values; dated, not proof of runtime behavior.
- **historical** — prior-audit finding IDs only; never used to establish current status.
- **runtime-probed** — none. The optional fixed-seed dispatcher probe was not authorized.

## Explicit non-probes
- No 365-day fixed-seed season run; no header profitability claim.
- No seed-1 or scripted-reference inference of economic viability.
- No second-season wear/resale decay measurement at runtime — source persistence only.

## Now-fixed items (verified against current source)
1. **Pre-commit lodging alert** — `observe-alerts.ts:1081-1104` (old claim "trafficability only" resolved).
2. **Combine-only mount and 1 h switch charge** — `machinery.ts:701,636,777` with live tool/activation callers.
3. **18% mismatch loss reachable and priced** — `harvest.ts:347-360` via `registry-work-order-harvest.ts`.
4. **Storm/cold header damage and flood protection** — live callers in `machinery-system.ts` / `infrastructure-assets.ts` / `registry/infrastructure.ts:802`.
5. **Source-owned work-order capacity** — header width read from catalog, not caller-supplied.

## Stale claims re-derived and removed from active findings
800000¢ resale mismatch (book anchor is persisted; the real gap is the cash basis, GH-04); missing combine-mount check; uncharged switch hour; dead mismatch branch; absent `repairStructureToolEntries` (now present as a documented slice); storm/cold skips; caller-controlled capacity.
