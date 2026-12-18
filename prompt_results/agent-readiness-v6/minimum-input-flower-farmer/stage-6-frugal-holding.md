# Stage 6 — Frugal holding (shelf life without a cooler, one-time spoilage, hidden cooler prerequisite)

**Verdict: Not functional for a no-cooler farm.** Evidence class: **source-verified**. Seed/ruleset/opening scenario/active domains: N/A (no run). Horizon: 365 days / 4 phases / 1,460 ticks. Runtime behavior **not re-probed**.

## Public tools and exact surface

| Tool / action | Phase | Domain | Registration | Availability predicate | Evidence |
|---|---|---|---|---|---|
| `manage_storage action:'hold_flowers'` | M/A/E | `storage` | `src/farmbench/tools/registry/storage.ts:2391` (one `manage_storage` entry) | ornamental bunch lot; **serviceable flower cooler required** | source-verified |
| `get_storage_status` | `*` | `observe` | `observability.ts:237` | none | source-verified |
| `build_structure structureKind:'flower_cooler'` | M/A/E | `operations` | `structures.ts:360` | cash for 400,000c capital | source-verified |
| `settle_florist_demand` | M/A/E | `markets` | `diversification.ts:600` | seed-derived demand headroom | source-verified |

## Evidence matrix

| Gate | Source evidence | Result |
|---|---|---|
| **Exposed** | `hold_flowers` is a routed action of the single `manage_storage` tool; `get_storage_status` phase `*` | Pass |
| **Reachable** | `holdFlowers` refuses with `COOLING_REQUIRED` / `COOLER_FULL` when no serviceable cooler (`storage.ts:1792-1806`); opening farm has no flower cooler (`scenario.ts#flowerCoolerStructureTemplate:165` has no live caller) | **Fail (MI-10)** |
| **Executed** | with a cooler, `holdFlowers` writes `storageStructureId`, `holdingTempC`, `holdingRhPct` (`storage.ts:1823-1848`); caller temp/humidity/grade/price echoed as ignored (`:1814-1821`) | Pass (cooler only) |
| **Effective** | no-cooler decay model exists: `NO_COOLER_TEMPERATURE_C = 24`, `NO_COOLER_RH_PCT = 55` (`flower-quality.ts:145-146`); `advanceFlowerQuality` picks ambient mode when no cooler link (`:160-170`); night caller derives mode from structure link (`crop-quality.ts:1302-1312`) | Pass as model; **unreachable via `hold_flowers` (MI-10)** |
| **Observable/recoverable** | `get_storage_status` shows lots/structures; refusal names `build_structure`/`repair_structure`/`hold_flowers` | Pass |
| **Settled/durable** | one-time decay stamp `lastFlowerDecayOrdinal`; expiry notices id-keyed (`flower-enterprise.ts:1007-1018`) | Pass |
| **Repeatable / lean tier** | no lean/no-cooler holding tier exists; every documented holding and sale path requires a cooler | **Fail (MI-10, MI-14)** |

## Complete trace

- **Cooler as hard prerequisite (Critical):** `flowerCoolingGate` (`infrastructure-assets.ts:435-481`) returns `COOLING_REQUIRED` when no bunch-denominated structure exists or the structure is unserviceable. It is called from:
  1. `crop-completion.ts#applyFlowerHarvestCompletion:1459-1492` — queues the whole-field order with `pausedReason: COOLING_REQUIRED` and a notice naming `build_structure`/`repair_structure`;
  2. `storage.ts#holdFlowers:1792-1799` — refuses `hold_flowers`;
  3. `market-channels.ts#sell_direct:799-814` — refuses **every** flower sale, including `flower_cull` lots.
  The cooler is 400,000c capital plus 24 owner hours (`FLOWER_COOLER_BUILD_SPEC`, `infrastructure-assets.ts:370-380`) and ~1,100c/day operating cost posted nightly (`postFlowerCoolerOperatingCost:683-724`, called from `market-system.ts:551`, once-keyed per structure/day). A no-cooler shoestring farm cannot harvest (whole-field), hold, or sell through the documented outlets (source-verified).
- **No-cooler decay is modeled but not selectable at the tool:** `advanceFlowerQuality` supports `holdingMode: 'no_cooler'` with ambient 24 °C / 55 % RH and a steeper decay (`flower-quality.ts:153-209`); `crop-quality.ts#advanceStoredCropQuality:1275-1363` drives it at Night. Unheld lots from the zoned path have no `storageStructureId`/holding setpoints, so the ambient branch is reachable for them — but `sell_direct` still demands a cooler. `holdFlowers` never stamps a `holdingMode` field; MI-05 is treated as resolved at the current owner because the night decay path derives mode from the cooler link (see README).
- **One-time spoilage:** graded lots expire once via `advancePostharvestNight`'s `gradedSpoiled` guard (`postharvest.ts:746`); flower lots decay once per day via `lastFlowerDecayOrdinal` (`crop-quality.ts:1286-1295`), and expiry notices are deduped by `NOTICE-FLOWER-EXPIRY-<lot.id>` (`flower-enterprise.ts:1007-1018`).
- **No hidden cooler prerequisite for *grading*:** `processHarvestLot` itself has no cooler requirement (stage 5); the cooler prerequisite is in the harvest/hold/sale gates.
- **Ledger/NAV:** a cooler is a NAV structure at registration cost with a condition write-down (`scoring.md:19,29`); operating cost debits `utilities`/`storage` and credits `cash` once daily. Avoiding it saves cash but is currently incompatible with the documented loop.

**Findings:** MI-10 (Critical), MI-11 (High, the zoned bypass), MI-14 (Low). See `findings-and-fixes.md`.
