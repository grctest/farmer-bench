# Stage 6 — Demand capacity and unsold bunches

**Stage verdict:** Not functional as a market bound. A demand-cap helper, headroom reader and settlement tool exist, but the cap is enforced at one outlet only (FBE-01), its tool's published schema omits the needed arguments (FBE-05), it is annual while documented as daily and far below cut yield (FBE-08), and its auto-cull leaves stale lot value (FBE-07).

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime not re-probed.

## End-to-end trace

- **Public tool/action & schema:** `settle_florist_demand` (`diversification.ts:600`, phase `M/A/E`, domain markets); published schema in `docs/reference/tools/markets-18.json` omits `quantity`/`qty`/`cropId` (FBE-05). `get_flower_enterprise_budget` publishes `demandCapBunches`/`settledBunches`/`headroomBunches`.
- **Registration/availability:** one registry entry; no placeholder; ignored caller args (`headroomBunches`, `demandCapBunches`, `capacityBunches`, `priceCents`, `price`) are echoed in `ignoredArgs`.
- **Handler:** `settleFloristDemand` reads `flowerDemandHeadroom` → `floristDemandCapBunches` (uniform draw keyed by seed/marketing/yearIndex/`florist-demand:${cropId}`, **no day**, so annual). Rejects `CAPACITY_EXCEEDED` when `requestedBunches > headroomBunches`; one settlement per `${yearIndex}:${cropId}:${day}`; over-capacity inventory is regraded to `cull` (FBE-07) rather than minting cash; unsold/expired lots can be paid-disposed through `disposeFlowerLot` (25 c/bunch).
- **Engine mutation:** cash/crop_sales posted once for the sold portion; leftover bunches regraded to cull; settlement record appended. Other outlets (`sell_direct` with `florist_direct` 2,400 bunch/day and `flower_cull` 900 bunch/day, `sell_spot`, `sell_product`, contracts) use channel capacity and never call the demand gate (FBE-01).
- **Scheduler/Night:** `advanceFlowerEnterpriseNight` publishes `FLOWER_SETTLEMENT` and expiry notices; no Night demand reset (cap is annual).
- **Persisted state/invariants:** `extendedSystems.flowerDemand.settlements`; `assertExtendedSubSeams` rejects duplicate keys/unknown crop; rollover snapshot `flowerDemandRolloverSnapshot` pins keys/cull totals for replay.
- **Observation/alert:** budget/observation expose cap, settled and headroom; `CAPACITY_EXCEEDED` returns `enablingTool: 'hold_flowers'`.
- **Ledger/NAV settlement:** sold revenue posts once; unsold culled bunches retain stale `valueCents` (FBE-07) and post no disposal cost unless the agent calls dispose. `contractSettlementMode`/`CONTRACT_FALLBACK_FACTOR` are not applied to flowers (non-contract-discounted), so no fake fallback cash is minted for an unsold lot.
- **Exact source symbols:** `flower-enterprise.ts#floristDemandCapBunches/#flowerDemandHeadroom/#settleFloristDemand/#flowerDemandRolloverSnapshot/#FLORIST_DEMAND_MIN_BUNCHES/#FLORIST_DEMAND_MAX_BUNCHES`, `diversification.ts:600-640`, `market-channels.ts#sell_direct`, `markets.json` channel definitions, `timing-curves.ts#contractSettlementMode/#CONTRACT_FALLBACK_FACTOR`.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Cap/headroom/settlement logic exists | `flower-enterprise.ts#settleFloristDemand` | source-verified |
| Only one caller of the demand gate | grep of `flowerDemandHeadroom`/`settleFloristDemand` across `src/` | source-verified (FBE-01) |
| Published schema omits real args | `markets-18.json` + `registry.ts#mutationToolArgKeys` | committed-artifact + source-verified (FBE-05) |
| Cap keyed by year, not day | `floristDemandCapBunches` draw key | source-verified (FBE-08) |
| Cap ≤480 vs 12,000 bunch/ac/cut | crop JSON + cap constants | source-verified (FBE-08) |
| Buyer cannot invent demand (tool ignores caller cap args) | `diversification.ts:619-625` | source-verified |
| Unsold lot incurs cooling cost but auto-cull posts no disposal cost | `market-system.ts:551`, `settleFloristDemand:583-613` | source-verified (FBE-07) |

**Gates:** Exposed ✗ (FBE-05) · Reachable ✓ by guessing args · Executed ✓ · Effective ✗ as market bound (FBE-01) · Observable ✓ (headroom) · Settled ⚠ (FBE-07) · Repeatable ✗ for a bounded enterprise.
