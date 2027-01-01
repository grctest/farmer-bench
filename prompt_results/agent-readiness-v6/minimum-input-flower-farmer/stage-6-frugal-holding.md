# Stage 6 — Frugal holding

**Prompt scope:** `get_storage_status`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` and `advancePostharvestNight`;
verify shelf life without a cooler, one-time spoilage, and that no hidden cooler prerequisite blocks
the sale. Record the absence of a lean/no-cooler flower path as a finding.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded profile; not re-probed) |
| Ruleset id | `realism_v1` |
| Opening scenario | canonical `createOpeningState`: F-001 40 ac, cash 10,000,000c, structures barn/machine shed/grain bin (no flower cooler) |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks / 1 crop year |

## End-to-end trace (complete)

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Registration | `manage_storage` — domain `storage`, action `manage`, phase `M/A/E`, action string `hold_flowers`; `get_storage_status` — domain `observe`, phase `*`; `build_structure` — `kind: 'flower_cooler'` | `src/farmbench/tools/registry/storage.ts` (L2593, L2642); `src/farmbench/tools/registry/observability.ts` (L247); `src/farmbench/tools/registry/structures.ts` (L465, L517) | source-verified |
| Availability predicate | `manage_storage` requires the `storage` domain (`hasDomain` → any structure present, true at open); `get_storage_status` is a read tool | `registry.ts#availableToolsForState`; `active-domains.ts#activeDomains` | source-verified |
| Handler — hold | `holdFlowers` refuses non-ornamental/non-bunch (`NON_ORNAMENTAL_LOT`), zero quantity (`INVALID_QUANTITY`), **no serviceable cooler (`COOLING_REQUIRED`)**, over capacity (`COOLER_FULL`); writes `storageStructureId`, `holdingTempC`, `holdingRhPct` from the cooler and echoes ignored caller setpoint/grade/price args | `src/farmbench/tools/registry/storage.ts#holdFlowers` (L1871) | source-verified |
| Cooler gate | `flowerCoolingGate` returns `COOLING_REQUIRED` + `enablingTool: 'build_structure'` when no cooler exists, `repair_structure` when the cooler is failed/unserviceable; `flowerLotCoolingGate` additionally requires the lot's `storageStructureId` to be a serviceable cooler | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` (L464), `#flowerLotCoolingGate` (L517), `#flowerCoolerCapacityGate` (L564) | source-verified |
| Cooler asset | `FLOWER_COOLER_CAPITAL_CENTS = 400_000`; capacity 2,400 bunches; 3.5 C / 92.5% RH; `buildFlowerCoolerStructure` posts a ledger entry and an infrastructure asset with a clamped resale basis; daily operating cost = energy (1,485c at 3.5C) + handling (225c at 92.5% RH) = **1,710c/day**, once-keyed | `infrastructure-assets.ts` (L397-413, L727-790, L796-870) | source-verified |
| Decay math | `advanceFlowerQuality` / `flowerDecayProfile`: `decayPerDay = (1 + tempPenalty + humidityPenalty) × spoilageFactor`; cooler 3.5 C / 92.5% RH → tempPenalty 0, humidityPenalty 0 → ≈1.0/day; no-cooler 24 C / 55% RH (`NO_COOLER_TEMPERATURE_C`, `NO_COOLER_RH_PCT`) → tempPenalty 3, humidityPenalty 0.75 → **4.75/day**. Grade steps down at <65% / <35% of initial vase life or 25% / 45% damage; cull at 0 vase life or 75% damage | `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` (L276), `#flowerDecayParameters` (L151-176) | source-verified arithmetic |
| Night caller | `advancePostharvestNight` ages dated graded lots, writes down 60% of value once and sets `gradedSpoiled: true` (guards on `gradedSpoiled` so a second Night never re-writes); `advanceFlowerEnterpriseNight` publishes expiry notices (`FLOWER_EXPIRY_DEADLINE` / `FLOWER_EXPIRED`) | `src/farmbench/engine/postharvest.ts#advancePostharvestNight` (L759); `src/farmbench/engine/flower-enterprise.ts#advanceFlowerEnterpriseNight` (L1001); `src/farmbench/engine/labor-system.ts` (L566-567) | source-verified |
| Shelf-life constant | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`; `SHELF_LIFE_SPOILAGE_SHARE = 0.6`; `gradedLotExpiryDay` = `year*365 + day + 7` | `src/farmbench/engine/postharvest.ts` (L200); `src/farmbench/engine/value-added-processing.ts` (L299, L451) | source-verified |
| Persisted state & invariants | Lot carries `storageQuality.flowerQuality`, `holdingTempC`, `holdingRhPct`, `lastFlowerDecayOrdinal`; `validFlowerQuality` invariant checks the snapshot | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` (L201) | source-verified |
| Observation / alert | `get_storage_status` flower rows: grade, vase life remaining/initial, turgor, damage, holdingTempC/RhPct, enablingTools; expiry alerts carry the lot id | `observability.ts#get_storage_status` (L342-375); `observe-alerts.ts` | source-verified |
| Ledger / NAV | One-time 60% write-down posts `losses`/`inventory`; cooler operating cost posts `utilities`+`storage`/`cash`; cooler structure enters NAV with a 0.5 forced-liquidation haircut | `postharvest.ts#advancePostharvestNight`; `infrastructure-assets.ts#postFlowerCoolerOperatingCost`; `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` (L1163) | source-verified |

## The lean / no-cooler finding (MF-01, Critical)

There is **no** lean holding tier. The path the persona needs — harvest, hold in a shed, sell lower
grade — is blocked at three separate gates:

1. `applyFlowerHarvestCompletion` calls `flowerCoolingGate(state)` and, when it fails, returns the
   state with the harvest order back to `queued`, `pausedReason: COOLING_REQUIRED`, no lot, no cut
   counter, plus a `COOLING_REQUIRED` notice.
2. `holdFlowers` calls `flowerCoolingGate(state)` and refuses `COOLING_REQUIRED`.
3. `sell_direct` calls `flowerLotCoolingGate(state, lot)` which requires an actual cooler link.

The no-cooler decay math (`NO_COOLER_TEMPERATURE_C = 24`, `NO_COOLER_RH_PCT = 55`, 4.75/day) exists
but is **only reachable when a cooler exists and has failed** (`crop-quality.ts` sets
`holdingMode: 'no_cooler'` when the linked cooler is unhealthy). A minimum-input farmer who never
builds a cooler can never mint a bunch lot at all.

## Other holding defects

- **MF-02 (High):** the whole-field harvest stamps cooler `holdingTempC`/`holdingRhPct` onto a lot that
  has **no `storageStructureId`**; the decay reader (`crop-quality.ts`) sees those fields, treats the
  lot as `cooler`, and applies 1.0/day decay to a lot sitting in a shed until `hold_flowers` is called.
- **MF-05 (Medium):** the zoned harvest stamps *neither* setpoint, so the identical un-held lot decays
  at 4.75/day. Whole-field and zoned paths disagree.
- **MF-08 (Medium):** a graded flower lot carries two clocks — the 7-day `gradedShelfLifeDays` expiry
  (fixed, ignores cooler/vase life) and the `advanceFlowerQuality` vase-life clock, which continues to
  run on a `-GRADED` cut-flower id because the skip only exempts `processed_*` ids.
- **MF-09 (Low):** `holdFlowers` never persists `holdingMode`; the field exists on `FlowerNightInput`
  but is only derived at read time.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| `get_storage_status` reports flower lots | yes (grade, vase life, turgor, damage, temp/RH) | source-verified |
| No-cooler holding allowed | **no** — `COOLING_REQUIRED` | source-verified |
| One-time spoilage write-down | yes — `gradedSpoiled` guard + once key | source-verified |
| Cooler prerequisite blocks the sale | yes — `flowerLotCoolingGate` in `sell_direct` (MF-07 for specialty) | source-verified |
| No-cooler decay mode reachable for a no-cooler grower | **no** — only via a failed cooler | source-verified |
| Cooler cost | 400,000c capital + 1,710c/day | source-verified arithmetic |
| Runtime reachability (seed 1) | **not re-probed** | — |

## Status

### Current status (post-remediation)

- **Functional.** The ambient/no-cooler tier mints, stores, decays and sells flower lots;
  `hold_flowers` persists `holdingMode`; cooler lots retain the cold-chain path; storage readout
  reports the structure and holding gate.

### Pre-remediation snapshot (2026-12-29)

- Evidence class: `source-verified` only.
- Runtime probe: not performed.
- Outcome: **not functional for the persona** — frugal/no-cooler holding is unavailable; the loop
  only runs after a 400,000c cooler is built.
