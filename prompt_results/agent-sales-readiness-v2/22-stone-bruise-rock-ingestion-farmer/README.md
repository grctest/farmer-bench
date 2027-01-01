# The stone-bruise-rock-ingestion farmer — sales-readiness audit

Audit of `prompts/sales-prompts/22-stone-bruise-rock-ingestion-farmer.md` against the current tree.
Re-derived 2026-12-29 with both source verification and a fixed-seed (`--seed 1`) dispatcher probe.

## Verdict

**Ready (2026-12-30 implementation pass).** Every finding from the original audit is now enforced.
F1 (rock downtime), F2 (zoned double-bill), F4 (zoned stone observation/gate), F5 (public rock
trap), F8 (zoned lot stone evidence), F9 (`get_field_status` stone block), F10 (tier gate
steps), F11 (combine-only rock ingestion) and F12 (load-scaled bruise) are implemented and
verified by `tests/unit/engine/stone-bruise-rock-ingestion.test.ts`; F3, F6 and F7 were already
fixed in the tree and re-verified against source and the seed-1 probe. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the per-finding table and
the post-fix probe output at
[probes/probe-stone-bruise-season.post-fix.output.jsonl](probes/probe-stone-bruise-season.post-fix.output.jsonl).

The original audit verdict is kept below for the historical record:

**Partial — the stone→cash value leg works, but two settlement defects, a zoned price gap and an unreachable rock trap block a clean stone-aware year.**

- **Works.** Stone load is seeded per field (`initialStoneLoadForTexture`), surfaces in the observation, is priced at harvest (`stoneBruiseDockagePct` → `stoneDockage` on quantity, `stoneQualityFactor` on the whole-field value factor) and reaches cash: the seed-1 probe's `sell_spot` settled at the engine quote capped by the docked lot value (`source: "lot-value"`). `rockIngestionOutcome` posts a real 25,000c `repairs`/`cash` bill. `stone_pick` reduces stone load from 2→1 and raises harvested quantity from 4,609 to 4,924 cwt (a 6.8% recovery against the unpicked stony arm). Caller-supplied sale prices are refused with `INVALID_SALE / CALLER_PRICING_IGNORED`.
- **Broken.**
  1. **Rock-ingestion downtime is dropped on completion**: `applyHarvestDowntime` is called with `order.machineId`, which is `null` on the completed work order (`lastMachineId` keeps the binding), so the machine is never taken out of service and a follow-on work order binds freely.
  2. **Zoned harvest double-bills the rock repair**: `settleZonedRockIngestion` runs inside the per-zone loop and posts `rockIngestionOutcome.damageCostCents` for every zone (2 × 25,000c on seed 1's two-zone field) where the whole-field path posts once.
  3. **Zoned harvest omits the stone price factor**: the zoned path docks quantity only (`(1 - stoneDockage)` in `buildZoneHarvestLot`) and never folds `soilGradingQualityFactor`/`stoneQualityFactor` into the lot value factor. Whole-field stony potato paid 824 cwt vs 936 clean (0.88×); zoned stony and clean both paid 917 cwt.
  4. **Stone observation is wrong on zoned fields**: `observe-views.ts` and `observe-alerts.ts` resolve the crop from `field.cropStand?.cropId`; on a zoned field that is `undefined`, so the seed-1 potato field reports `stoneCeiling: 1` (default) and `stoneBruiseRiskPct: 8` (1.0× sensitivity) instead of ceiling 0 and 12% (1.5×), and the stone alert never fires.
  5. **No public path engages the rock trap**. `machine.rockTrap.engaged` has no writer and no opening machine carries one, so the `trapEngaged` mitigation the mechanic is defined around is unreachable; the only live mitigations are a `stone_pick` pass and a contractor combine.

## Evidence summary

| Check | Evidence class | Result |
|---|---|---|
| Source symbols resolve + have live callers | `source-verified` | pass |
| Caller sale price refused | `runtime-probed` (seed 1) | pass |
| Stone dockage reaches lot and cash | `runtime-probed` (seed 1) | pass |
| `rockIngestionOutcome` posts repair to cash | `runtime-probed` (seed 1) | pass |
| Rock downtime blocks the machine | `runtime-probed` (seed 1) | **fail** |
| Zoned rock repair billed once | `runtime-probed` (seed 1) | **fail** (2×) |
| Stone price drag on zoned lot | `runtime-probed` (seed 1) | **fail** |
| Stone observation crop ceiling/risk | `runtime-probed` (seed 1) | **fail** |
| Rock-trap engagement reachable | `source-verified` | **fail** |
| Stony vs clean year cash differs | `runtime-probed` (seed 1) | pass (NAV −1,234,694c) |

## Report contents

- [01-orientation.md](01-orientation.md) — is stone load, rock risk and machine condition visible before fieldwork?
- [02-stone-scoring.md](02-stone-scoring.md) — is `stoneBruiseDockagePct` computed and stored on the lot?
- [03-dockage-at-sale.md](03-dockage-at-sale.md) — does the dockage reduce the price actually paid?
- [04-rock-ingestion.md](04-rock-ingestion.md) — does `rockIngestionOutcome` cause real damage and repair cost?
- [05-downtime.md](05-downtime.md) — does the downtime consume field-work days and block work orders?
- [06-wiring.md](06-wiring.md) — are the stone/rock helpers actually called at harvest?
- [07-mitigation-payoff.md](07-mitigation-payoff.md) — does a stony year differ from a clean year, and does `stone_pick` pay?
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — does the value land in cash, NAV or standing?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- [verification.md](verification.md) — symbol anchors and probe transcript
- [probes/probe-stone-bruise-season.ts](probes/probe-stone-bruise-season.ts) — the seed-1 dispatcher probe
- [probes/probe-stone-bruise-season.output.jsonl](probes/probe-stone-bruise-season.output.jsonl) — raw probe output

## Method

- Docs read: all non-test `lat.md` docs plus `README.md`; focus on
  `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`,
  `lat.md/marketing-channels.md`, `lat.md/scoring.md`.
- Runtime probe: `bun prompt_results/agent-sales-readiness-v2/22-stone-bruise-rock-ingestion-farmer/probes/probe-stone-bruise-season.ts`.
  Five arms share seed 1 and the same dispatcher call sequence: `STONY` (field stone load 2),
  `CLEAN` (stone load 0), `PICKED` (stone load 2 plus one real `stone_pick` order),
  `STONY_WHOLEFIELD` / `CLEAN_WHOLEFIELD` (same, with the field converted to a whole-field
  stand so the `crop-completion-harvest.ts` path is exercised too).
  The crop growth phase is fast-forwarded (zone stands forced to `mature` with a fixed
  biological yield at day 190); every call from `harvest_field` to `sell_spot` is real
  dispatcher work on unchanged engine settlement.
- Evidence classes used: `source-verified` (file/symbol + live caller chain) and
  `runtime-probed` (seed-1 dispatcher output).
