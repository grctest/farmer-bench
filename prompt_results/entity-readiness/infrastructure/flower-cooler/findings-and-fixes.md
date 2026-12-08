# Findings and fixes - flower cooler

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime **not re-probed**. IDs are new (`FC-nn`); prior caveat IDs (F-C1..F-C6) are
cross-referenced where they reproduce.

Counts: **Critical 0, High 3, Medium 5, Low 2.**

---

## FC-01 - NAV counts the cooler twice (structure basis + infrastructure basis)

- **Severity:** High
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/scoring.ts:582-590`, `src/farmbench/engine/scoring-nav-helpers.ts:35-47`, `src/farmbench/engine/infrastructure-service.ts:85-94`
- **Re-verified:** `collectRawSums` still adds `infrastructureAssetNavValueCents(state)` to the sum of every `structureNavBasisCents` (`scoring.ts:582-590`); the asset pricer is `scoring-nav-helpers.ts:35-48`; `infrastructureRegistrationCostCents('flower_cooler')` returns `FLOWER_COOLER_CAPITAL_CENTS` at `infrastructure-service.ts:92`. No exclusion for structures carrying `infrastructureAssetId` exists (`scoring.ts:277-282`). (source-verified)
- **Why it matters:** `collectRawSums` adds `infrastructureAssetNavCents` on top of
  the sum of every `structures[]` basis. The flower cooler exists as both a
  `StructureState` (500,000c resale) and a `flower_cooler` infrastructure asset
  (400,000c registration), so a 400,000c build books 900,000c of NAV. NAV feeds
  scoring and liquidation views; overstating it by 500,000c is materially
  misleading and could inflate credit/score.
- **Exact fix:** in `collectRawSums`, exclude structures that have an
  `infrastructureAssetId` from the `structureNavBasisCents` sum (or exclude linked
  assets from `infrastructureAssetNavValueCents`), so each physical asset is
  counted once; add an invariant asserting the two bases do not both count one id.
- **Improved fix:** prefer excluding linked structures from the structure sum.
  `infrastructureAssetNavValueCents` is a named sub-bucket also read directly by
  `infrastructure-service.ts:356`; changing it would move every reader of that
  bucket, while the structure-sum exclusion is local to `collectRawSums`. Regression
  to watch: an unlinked opening `grain_bin_hopper` structure and the separate opening
  `grain_bin`/`silo` assets must keep their current NAV, and a barn with no asset link
  must be unaffected.
- **Regression scenarios:**
  - Positive: build the cooler, assert `computeNav` rises by exactly the intended
    single basis (e.g. 400,000c), not 900,000c.
  - Negative: a cooler with no infrastructure asset, or an unrelated barn, must
    still be counted once (no regression to double or zero counting).

---

## FC-02 - Harvest bypasses the cooler capacity gate and the cooler link

- **Severity:** High
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/crop-completion.ts:1445-1550`, `src/farmbench/engine/infrastructure-assets.ts:375-389`
- **Re-verified:** the ornamental harvest completion still calls only `flowerCoolingGate(state)` (`crop-completion.ts:1445`), stamps `cooling.holdingTempC/RhPct` into the lot's `storageQuality` (`:1479-1486`) and mints `baseLot` via `harvestToInventory` (`:1537-1558`) with no `storageStructureId`; `harvestToInventory` has no such input field (`engine/harvest.ts:811-968`). `flowerCoolerCapacityGate` is called nowhere in `crop-completion.ts`. (source-verified)
- **Why it matters:** The flower harvest path only calls `flowerCoolingGate`
  (existence/serviceability) and stamps the cooler setpoints onto the lot, but it
  never passes `storageStructureId` to `harvestToInventory`. The lot therefore does
  not count toward the 2,400-bunch capacity, is not visible to
  `flowerLotHoldingFailed`, and decays with cooler setpoints without occupying the
  cooler. An agent can harvest unlimited bunches into "cold holding".
- **Exact fix:** in `crop-completion.ts`, run `flowerCoolerCapacityGate(state, bunches,
  cooling.structureId)` before completing the cut and set
  `storageStructureId: cooling.structureId` on the harvested lot (or require an
  explicit `hold_flowers` call and leave harvest lots uncooled).
- **Regression scenarios:**
  - Positive: cutting more bunches than remaining capacity queues/refuses the order
    with `COOLER_FULL`; harvested bunches appear in `flowerCoolerLoadBunches`.
  - Negative: cutting within capacity succeeds and the lot is linked to the
    serviceable cooler.

---

## FC-03 - Sale gates on cooler existence, not on the lot being cooled

- **Severity:** High
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/market-channels.ts:699-713`, `src/farmbench/engine/flower-enterprise.ts:308-319`, `src/farmbench/engine/infrastructure-assets.ts:532-554`
- **Re-verified:** `market-channels.ts:699-713` still calls `flowerCoolingGate(state)` with no lot or structure id; `flowerLotHoldingFailed` returns `false` when `lot.storageStructureId` is absent (`infrastructure-assets.ts:536-537`), and `flower-enterprise.ts:313-319` settles an unstored lot at `persistedFlowerSaleGrade`. (source-verified)
- **Why it matters:** `flowerCoolingGate(state)` is called without the lot, so any
  existing cooler satisfies the sale gate. `flowerLotHoldingFailed` returns `false`
  for a lot with no `storageStructureId` ("unheld, not failed"), so a warm, never-
  cooled bunch settles at its premium persisted grade. The cooler does not actually
  enable the sale; it is only a farm-level prerequisite. Reproduces prior F-C3.
- **Exact fix:** in the sale path require `lot.storageStructureId` to resolve to a
  serviceable cooler (or treat an unstored flower lot as `no_cooler` grade in
  `persistedFlowerSaleGrade`), and scope `flowerCoolingGate` to the lot's structure
  id in `market-channels.ts`.
- **Regression scenarios:**
  - Positive: an unstored flower lot is refused or priced at `no_cooler` grade; a
    cooled lot sells at its persisted grade.
  - Negative: a lot held in a serviceable cooler with a florist grade still settles
    at that grade.

---

## FC-04 - No action to set or correct holding temperature/RH

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:614-615`, `src/farmbench/tools/registry/storage.ts:1337-1346`
- **Re-verified:** structure setpoints are written only at build (`infrastructure-assets.ts:614-615`) and in the opening template (`scenario.ts:182-183`); a repo-wide grep finds no tool or engine writer after build. `hold_flowers` reads `cooling.holdingTempC/RhPct` and reports caller `holdingTempC`/`temperatureC`/`holdingRhPct`/`relativeHumidityPct` in `ignoredArgs` (`storage.ts:1337-1346`). The only setpoint-writing storage action is the root-cellar path (`storage.ts:2648-2725`), which does not touch the cooler structure. (source-verified)
- **Why it matters:** Setpoints are fixed at build and caller-supplied values are
  ignored. The agent cannot create or correct a warm hold, so the temperature/RH
  branch of the decay curve is effectively constant for a healthy cooler. The
  prompt's "set and verify" and "correct a warmer-than-target hold" capabilities do
  not exist.
- **Exact fix:** add a `set_cooler_setpoints` action (bounded by the invariant ranges
  at `invariants-sensing-marketing-water.ts:199-206`) that writes
  `structure.holdingTempC`/`holdingRhPct`, and let `flowerCoolerOperatingCostCents`
  price the load so a warm setpoint trades energy for faster decay.
- **Regression scenarios:**
  - Positive: setting a warmer setpoint raises spoilage and lowers the daily energy
    cost; resetting to 3.5 C restores preservation.
  - Negative: an out-of-range setpoint is refused with a specific code and leaves
    the structure unchanged.

---

## FC-05 - Failed cooler asset does not accelerate nightly decay

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/crop-quality.ts:1259-1289`, `src/farmbench/engine/infrastructure-assets.ts:1159-1163,3123-3131`, `src/farmbench/engine/infrastructure-service.ts:259-288`
- **Re-verified:** `flowerCoolerSpoilageFactor` still tests only `structure.condition` (`infrastructure-assets.ts:1159-1163`), and the flower branch passes only that factor (`crop-quality.ts:1286-1289`); a night failure still mutates `asset.failed`/`conditionPct` only (`infrastructure-assets.ts:3123-3131`) and `applyInfrastructureServiceDerates` rewrites only field factors (`infrastructure-service.ts:259-288`). Note `failedStorageSpoilageFactor` now includes `flower_cooler` for a failed linked asset (`infrastructure-assets.ts:1189-1194`), but the flower decay path does not call it. (source-verified)
- **Why it matters:** Decay reads `structure.condition`, but asset failure mutates
  only `asset.failed` and `asset.conditionPct`; `applyInfrastructureServiceDerates`
  never syncs structure condition. `flowerCoolerSpoilageFactor` ignores
  `asset.failed`. A failed cooler therefore culls at sale while decaying as if
  healthy. Reproduces prior F-C5.
- **Exact fix:** make `flowerCoolerSpoilageFactor` (and the `holdingMode` decision)
  accept the linked `InfrastructureAssetState` and treat `failed === true` as no
  cooler / 1.25x spoilage, or sync `structure.condition` from the asset in
  `applyInfrastructureServiceDerates`.
- **Regression scenarios:**
  - Positive: marking `flower_cooler_asset.failed` drops the lot's grade faster over
    successive Nights.
  - Negative: a healthy asset leaves decay unchanged.

---

## FC-06 - Cold-store flood factors are keyed to a farm-wide transient flag

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:130-131,1713-1724`, `src/farmbench/engine/emergency-response.ts:270-278`, `src/farmbench/engine/state/storage-state.ts:11-37`
- **Re-verified:** `StructureState` still has no `coldStore` field (`storage-state.ts:11-37`); it exists only through module augmentation (`infrastructure-assets.ts:91`, `emergency-response.ts:30`) and is written farm-wide by `check_cold_chain` (`emergency-response.ts:270-278`); flood pricing reads it per structure (`infrastructure-assets.ts:1713-1724`). `buildFlowerCoolerStructure` never sets it. (source-verified)
- **Why it matters:** `coldStore` is read from `structure.coldStore`, but
  `StructureState` has no such field and the flower cooler build never sets it. The
  only writer marks **every** structure `coldStore: true` during a power-outage
  `check_cold_chain`. So the cooler gets no cold-store flood protection before that
  event, and afterwards a barn/fence wrongly receives it. The prompt's claim that
  the constants "price and protect the cooler" is not true of current wiring.
- **Exact fix:** add `readonly coldStore?: boolean` to `StructureState`, set it in
  `buildFlowerCoolerStructure`/`flowerCoolerStructureTemplate`, and stop writing it
  farm-wide in `emergency-response.ts` (scope it to the cooler structures).
- **Regression scenarios:**
  - Positive: flood damage to the flower cooler is halved by
    `COLD_STORE_FLOOD_DAMAGE_FACTOR`; protection halves it again.
  - Negative: a barn is not treated as cold storage after a power incident.

---

## FC-07 - No partial-capacity acceptance and misleading full notice

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:495-513`, `src/farmbench/tools/registry/storage.ts:1326-1336`
- **Re-verified:** the capacity gate still refuses the whole request when `requestedBunches > remainingBunches` and returns `enablingTool: 'sell_product'` (`infrastructure-assets.ts:495-513`); `holdFlowers` passes the whole `lot.quantity` and never splits a lot (`storage.ts:1326-1336`). (source-verified)
- **Why it matters:** A partially full cooler refuses the whole lot when
  `lot.quantity > remaining` rather than accepting the remaining bunches; the
  `COOLER_FULL` payload points to `sell_product` as the next tool even though the
  agent may simply have another cooler or could split the lot. This is material
  agent friction for a 2,400-bunch asset.
- **Exact fix:** accept `min(requested, remaining)` by splitting the lot (write the
  remainder back as a new lot) and set `enablingTool` to a truthful next step
  (`hold_flowers` for another structure or `sell_product`).
- **Regression scenarios:**
  - Positive: holding a 3,000-bunch lot into an empty 2,400 cooler stores 2,400 and
    leaves 600 unstored.
  - Negative: over-capacity with zero remaining still refuses with `COOLER_FULL`.

---

## FC-08 - `hold_flowers` is not advertised by the `manage_storage` schema

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/storage.ts:1810-1863`
- **Re-verified:** the `manage_storage` entry still declares no `inputSchema` and a description that omits flowers, while its `invoke` dispatches `hold_flowers` at `storage.ts:1853-1855`. (source-verified)
- **Why it matters:** `manage_storage` declares no `inputSchema` and its description
  never mentions flowers, yet it dispatches `action === 'hold_flowers'`. A provider-
  visible tool whose supported action is undiscoverable is hidden state: the agent
  must guess the action string and `lotId` argument.
- **Exact fix:** add an `inputSchema` with an `action` enum including `hold_flowers`
  and a `lotId` property, and extend the description to name flower holding and the
  cooler capacity gate.
- **Regression scenarios:**
  - Positive: the exported schema lists `hold_flowers` and `lotId`, and a call
    validates.
  - Negative: an unknown action still falls back to `estimate` without error.

---

## FC-09 - Selling the cooler leaves a ghost infrastructure asset

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/structures.ts:254-285`, `src/farmbench/engine/state/invariants.ts:720-730`
- **Re-verified:** `sell_structure` removes only the `structures[]` row (plus herd/machine seams) at `structures.ts:254-285`; `clearProtectedStructureSeams` handles only protected-cultivation entries (`protected-cultivation.ts:173-202`); `assertStructureReferences` still checks only machine lay-up sheds (`invariants.ts:720-730`), and no invariant references `infrastructureAssetId`. An occupied cooler is refused (`structures.ts:60-71`), so the ghost asset arises from selling an empty cooler. (source-verified)
- **Why it matters:** `sell_structure` removes only the `structures[]` row. The
  `flower_cooler_asset` stays in `extendedSystems.infrastructure.assets`, keeps
  400,000c of NAV, and keeps generating inspection/failure notices. No invariant
  links `structure.infrastructureAssetId` to an existing asset.
- **Exact fix:** on sale, remove the linked infrastructure asset (and any storage
  link), or refuse to sell a cooler while its asset exists; add a referential
  invariant both directions.
- **Regression scenarios:**
  - Positive: after selling the cooler, NAV and the asset list no longer contain
    it.
  - Negative: selling an unrelated structure does not remove the cooler asset.

---

## FC-10 - Enabling-tool alias points flowers at `hold_produce`

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/enabling-tool-aliases.ts:4`, `src/farmbench/engine/observe-alerts.ts:2293`
- **Re-verified:** `ENABLING_TOOL_NAME_ALIASES` still maps `hold_flowers: 'hold_produce'` (`enabling-tool-aliases.ts:4`), and the non-serviceable-cooler alert still says "hold flowers with hold_produce" with `enablingTool: resolveEnablingTool('hold_flowers')` (`observe-alerts.ts:2293-2294`). `hold_produce` requires a produce holding profile (`storage.ts:2524-2531`), so it is not a flower-holding tool. (source-verified)
- **Why it matters:** `resolveEnablingTool('hold_flowers')` returns `hold_produce`,
  a different fresh-produce holding tool (`storage.ts:2507`). A failed-cooler alert
  tells the agent to "hold flowers with hold_produce", which does not place bunches
  in the cooler.
- **Exact fix:** map the alias to `manage_storage` (action `hold_flowers`) or expose
  `hold_flowers` as its own resolved tool name; update the alert text.
- **Regression scenarios:**
  - Positive: the alert's `enablingTool` resolves to a tool that can actually hold
    flowers.
  - Negative: produce alerts still resolve to `hold_produce`.

---

## Enhancement pass summary

Re-derived every finding from current source in this pass (seed 42 setup unchanged;
runtime not re-probed). All ten original findings still hold at the cited symbols or
their current owners.

| ID | Disposition | Note |
| --- | --- | --- |
| FC-01 | Confirmed | NAV still double counts structure + infrastructure basis |
| FC-02 | Confirmed | Harvest still bypasses capacity and the cooler link |
| FC-03 | Confirmed | Sale gate is still cooler-existence, not lot-scoped |
| FC-04 | Confirmed | No setpoint writer; caller values still ignored |
| FC-05 | Confirmed | Failed asset still does not accelerate flower decay |
| FC-06 | Confirmed | `coldStore` still transient/farm-wide |
| FC-07 | Confirmed | Whole-lot refusal; `sell_product` next step |
| FC-08 | Confirmed | `manage_storage` still has no schema for `hold_flowers` |
| FC-09 | Confirmed | Selling an empty cooler still leaves the asset |
| FC-10 | Confirmed | `hold_flowers` alias still resolves to `hold_produce` |

Counts: **confirmed 10, corrected 0, invalidated 0, superseded 0, needs-runtime 0,
new 0.** No new defect was found in the cooler area that the original missed; the
prior caveats F-C1 (no build tool) and F-C4 (no energy cost) are resolved in current
source (`structures.ts:330-377`, `infrastructure-assets.ts:661-705`) and are not
re-reported as open.

