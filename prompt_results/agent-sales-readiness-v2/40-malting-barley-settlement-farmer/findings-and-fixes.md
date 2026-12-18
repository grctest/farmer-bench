# Findings and fixes — malting barley settlement

Verdict **READY-WITH-GAPS**: the spec-driven malting premium and feed discount are live
settled cash, but the agent-facing loop and the committed evidence for this persona have
real gaps. Findings are severity-ranked. "Probe" means the fixed-seed dispatcher probe
documented in `07-probe.md` (`createRun({seed:'1'})` + `createSession` + `invokeTool`).

---

## F1 [High] The malting evidence lanes are cosmetic

- **Where:** `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SPECS.specialty_ip_malting_sale`
  (lines 789-808); `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES`
  (lines 1379-1385) with `saleLens` (lines 668-716); committed output
  `docs/reference/scripted-year-baseline.json`.
- **Why:** the scenario sells a **corn** lot through `sell_spot` after calling
  `get_malting_n_guidance({crop:'corn'})`; the lens hard-codes `productId: 'corn'` and
  compares `{grade:'US No. 1'}` vs `{grade:'sample'}` at 500 vs 300 c/bu. The committed
  artifact shows the scenario's tool codes (`get_malting_n_guidance`, two `end_phase`,
  `sell_spot`) and the lens delta 28,940 c on seed 3. Neither path calls
  `maltingBarleySettlementCents`, reads `MALTING_PREMIUM_CENTS_PER_BU` or touches a barley
  lot, so a malting regression cannot be detected.
- **Fix:** rebuild the scenario as a barley lot with `harvestReport`, a signed
  `malting_barley` contract and filed documents, settling via `settle_specialty_contract`
  (and once via `settle_elevator`); rebuild the lens as malting-grade vs feed-grade on a
  barley lot or add a dedicated `maltingSettlementLens` asserting the 190 c/bu spread.
- **Evidence:** source-verified + committed-artifact.

## F2 [High] The elevator is a second, ungated malting settlement authority

- **Where:** `src/farmbench/tools/registry/logistics.ts:1826-1865`
  (`settle_elevator` malting branch) vs `src/farmbench/tools/registry/markets-specialty.ts:1407-1583`
  (`settle_specialty_contract` malting branch).
- **Why:** the elevator branch fires for any barley lot graded `malting` **or** `feed`
  and pays `price + MALTING_PREMIUM_CENTS_PER_BU` whenever the spec numbers pass. It
  requires no malting contract, no documents and no identity gates, and it pays a
  premium on a feed-graded lot.
- **Probe:** malting grade, spec met → 600 c/bu, +60,000 c; **feed grade, in-band spec
  numbers → 546 c/bu, +54,600 c**; feed grade, failed spec → 356 c/bu, +35,600 c.
- **Fix:** extract one `maltingSettlementForLot(state, lot)` used by both handlers; require
  a persisted malting programme/contract (or at minimum `grade === 'malting'`) in the
  elevator branch; never pay the premium on a feed grade.
- **Evidence:** probe-verified.

## F3 [High] `get_malting_n_guidance` rejects the arguments its handler reads

- **Where:** `src/farmbench/tools/registry/observability.ts#getMaltingNGuidance`
  (lines 2136-2231) reads `fieldId`, `nitrogenTiming` and `soilNSupplyLbAc`; the provider
  schema comes from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
  (line 1406-1408) and has no `get_malting_n_guidance` entry in `TOOL_ARG_KEYS_BY_NAME`
  (line 297); read-only narrowing drops unnamed keys.
- **Probe:** `{}` → OK (`soilNSupplyLbAc: 20`, `pre_plant`, band 18-176);
  `{fieldId:'F-001'}`, `{crop:'barley'}`, `{nitrogenTiming:'top_dress'}`,
  `{soilNSupplyLbAc:80}` → `VALIDATION_ERROR` "must NOT have additional properties".
  Only the generic `seedLotId`/`lotId` aliases pass.
- **Fix:** give the tool an explicit `inputSchema` (or add the keys to
  `TOOL_ARG_KEYS_BY_NAME` and name them in the description), including `fieldId`,
  `crop`, `nitrogenTiming`, `soilNSupplyLbAc`, `seedLotId`.
- **Evidence:** probe-verified.

## F4 [High] The sales observation slice is pruned before it shows a barley lot

- **Where:** `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`
  (lines 41-92), `SALES_SLICE_CHAR_BUDGET = 900` (line 48) and
  `SALES_SLICE_PRUNE_ORDER` (lines 51-69), consuming
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1248).
- **Why:** the prune order deletes `saleableLots` (the row carrying `proteinPct`,
  `moisturePct`, `cropQualityOutlook`, spot quote and `enablingTool`) before it deletes
  `credentials`, `culls` and `marketPositions`; `buyerTerms` is pruned first of all, so
  buyer terms vanish before anything else when the budget is tight.
- **Probe:** with a malting barley lot in inventory, `get_observation` returned `sales`
  keys `["credentials"]` only.
- **Fix:** keep the saleable-lot decision rows and prune low-value slices first, or
  compact the row (short field names, top-N) so the budget covers it; alternatively raise
  `SALES_SLICE_CHAR_BUDGET`.
- **Evidence:** probe-verified.

## F5 [High] The malting germination spec is seed-lot quality, caller-settable, stale and read from two places

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:973-1008`
  (`harvestGerminationPct = resolvedSeedGerminationPct(...)`),
  `src/farmbench/engine/crop-completion.ts#resolvedSeedGerminationPct` (lines 381-399),
  `src/farmbench/engine/input-market.ts#mintOrderedSeedLot` (lines 539-593, default 92),
  `src/farmbench/tools/registry/inputs.ts:285-349` (caller `germinationPct`),
  `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (lines 1519-1543
  early-return vs 1557-1627 decay block),
  `src/farmbench/tools/registry/markets-specialty.ts:1455-1469` (claim reads
  `report.germinationPct`) vs `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs`
  (lines 185-232, refusal reads `lot.germinationPct`, never passes `holdingDays`).
- **Why:** the ≥95% malting gate is satisfied by the purchased seed lot's declared
  germination, not by the harvested grain. Certified dealer seed defaults to 92, so a
  default order can never make malting; a caller can raise it at order time. Stored
  malting/feed lots never update `germinationPct` in the nightly sweep, so both the claim
  and the refusal read stale values, from different fields.
- **Fix:** derive harvest germination from the harvested stand (or persist one measured
  lot germination and decay it); reject or provenance-tag caller germination overrides;
  move the germination decay ahead of the malting/feed early return; pass `holdingDays`
  and read one germination authority in claim and refusal.
- **Evidence:** source-verified.

## F6 [Medium] `proteinInputs` is never cleared, so the N program leaks across years

- **Where:** writer `src/farmbench/engine/crop-operations.ts:613-673`; reader
  `src/farmbench/engine/crop-completion-harvest.ts:979-990`; the post-harvest rebuild
  removes only `cropStand` (`crop-completion-harvest.ts:453-470`); no rollover/plant path
  resets it (grep-verified across `src/farmbench`).
- **Why:** next year's barley crop inherits last year's `passes`/`proteinPct`; with no new
  N it still grades on the old spec, and with new N the passes sum across years.
- **Fix:** clear `proteinInputs` in the post-harvest field rebuild and assert it in
  `src/farmbench/engine/state/invariants-foundation.ts:108-120`.
- **Evidence:** source-verified.

## F7 [Medium] The cleanout identity gate reads a different seam than the cleanout tool

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord`
  (lines 278-316) reads `hygieneFor(state)?.machines[].lastCleanoutDay`;
  `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry`
  (lines 398-519) writes `machinery.machines[].lastCleanoutDay` but is **never spread into
  a registry group** (`machinery.ts:105-116` imports only calibrate/refuel/lay-up/etc.);
  the only hygiene cleanout writer is `manage_sprayer` →
  `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` (lines 584-641).
- **Why:** an agent that cleans its planter/combine with the obvious tool still gets
  `cleanoutEvidence: "no_evidence"`; an unevidenced 0/0 log never counts as met
  (`src/farmbench/engine/specialty-contracts.ts:261-285`). To pass, the agent must register
  the planter/combine as "sprayers" and clean them through `manage_sprayer`.
- **Fix:** register `clean_implement`; have `deriveIdentityRecord` read the machinery
  cleanout record too; or make the gate return an enabling tool for cleanout.
- **Evidence:** source-verified (seed-1 specialty probe returned `IDENTITY_GATES_FAILED`
  with `cleanout: false`, `cleanoutEvidence: "no_evidence"`).

## F8 [Medium] The signed contract is not stamped on the field/lot, so the observed premium is 0

- **Where:** `src/farmbench/engine/observe-views.ts:1660-1676` reads top-level
  `lot.programmeId`; `src/farmbench/engine/harvest.ts#harvestToInventory` (lines 938-961)
  stamps it only from `field.specialtyIdentity.programmeId`
  (`crop-completion-harvest.ts:1415-1417`); the only field-identity writers are
  `sample_lot` / `record_isolation` (`markets-specialty.ts:152-184`), neither of which
  runs at planting from a contract.
- **Probe:** a malting lot without top-level `programmeId` → `identityPreserved`
  `premiumCentsPerBu: 0`; adding `programmeId` → 150.
- **Fix:** stamp `specialtyIdentity.programmeId` on plant completion from the bound
  contract (`src/farmbench/engine/specialty-contracts.ts#programmeIdForContract`,
  lines 594-615, already used by `registry-work-order-planting.ts:1310-1333`), and make the
  observation fall back to `lot.specialtyIdentity?.programmeId` or malting grade.
- **Evidence:** probe-verified.

## F9 [Medium] A signed malting specialty contract does not count as an open buyer contract

- **Where:** `src/farmbench/engine/crop-completion.ts#hasOpenContractForCrop`
  (lines 490-498) reads only `state.market?.contracts`; consumed by
  `src/farmbench/engine/crop-completion-harvest.ts:953-966` through
  `contractSettlementMode`, with `barley` in
  `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`
  (lines 1042-1064).
- **Why:** a signed `malting_barley` contract lives in
  `extendedSystems.signedSpecialtyContracts` (`specialty-contracts.ts:37-52`) and is
  invisible to the harvest factor, so the lot still takes the 0.8x fallback.
- **Fix:** count open specialty contracts covering the crop in the harvest contract check,
  or explicitly document that a separate forward contract is required.
- **Evidence:** source-verified.

## F10 [Medium] Settlement responses misreport the economics

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts:1549-1582` publishes
  `settlementCents: amount` (the generic `contractSettlementCents`, line 1343-1347) and
  `maltingPriceCentsPerBu: contractPrice` even when `specsMet` is false; the claim reason
  from `src/farmbench/engine/specialty-contracts.ts#maltingContractClaimStatus`
  (lines 456-495) is never copied into the response outside the missing-spec branch.
- **Probe:** in-spec → `settlementCents: 45000`, `payableCents: 60000`;
  out-of-spec → `maltingPriceCentsPerBu: 546`, actual price 356, no `reason`.
- **Fix:** publish `settlementCents` equal to the posted payable; only publish the malting
  price when `specsMet`; include `specsMet` per spec component and `claimReason`.
- **Evidence:** probe-verified.

## F11 [Low] `get_malting_n_guidance` reads germination from any crop's seed lot

- **Where:** `src/farmbench/tools/registry/observability.ts:2184-2193` picks the first
  inventory seed lot with `germinationPct`, regardless of crop or product.
- **Why:** a corn or soybean seed lot can be reported as the malting-barley germination,
  and a named `seedLotId` that is not a seed lot silently yields `null`.
- **Fix:** filter to barley seed products and report the source lot id/crop with the value.
- **Evidence:** source-verified.

## F12 [Low] Identity evidence is caller-declarable

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#recordIsolation`
  (lines 693-756) accepts any finite `distanceM`; `file_specialty_document`
  (lines 553-616) records a document name with no artifact or content check.
- **Why:** the isolation gate and the paperwork gate are assertions, not state-derived
  evidence; the `malting_spec` document carries no protein/moisture/germination values
  (those come from the harvest report at settlement).
- **Fix:** derive isolation from field geometry/neighbour records and bind documents to a
  filed artifact (or at least require the values the document attests).
- **Evidence:** source-verified.

## F13 [Low] Dead legacy specialty seam leaves a dead availability branch

- **Where:** `src/farmbench/engine/state/types.ts:256` declares
  `specialtyContracts?: { contracts: number }`; no code writes it (grep-verified), while
  `src/farmbench/engine/profit-opportunities.ts:665-677` reads it for `sell_specialty_ip`.
- **Why:** the branch is always false and does not see the real
  `signedSpecialtyContracts` seam.
- **Fix:** read `signedSpecialtyContracts.contracts.length` and delete the legacy seam.
- **Evidence:** source-verified.

## F14 [Low] The malting tool surface is absent from `lat.md`

- **Where:** no `lat.md` document mentions `get_malting_n_guidance`,
  `get_quality_schedule`, `sign_specialty_contract`, `file_specialty_document`,
  `sample_lot`, `record_isolation` or `settle_specialty_contract` (grep-verified).
- **Why:** an agent designer reading the knowledge graph learns the spec constants but not
  the tools or the order of operations.
- **Fix:** document the malting tech tree in `lat.md/marketing-channels.md` with the
  sign → file → sample/isolate/clean → harvest → settle sequence.

---

## Verified working (no finding)

- `maltingBarleyQuality` has three production callers and stamps both harvest grade and
  settlement eligibility (`crop-completion-harvest.ts:992`, `crop-quality.ts:2387`,
  `specialty-contracts.ts:481`).
- Both malting constants are consumed by the two live settlement handlers
  (`markets-specialty.ts:1527-1529`, `logistics.ts:1852-1855`) and move cash in probes.
- Caller prices are rejected and echoed in both outlets (`logistics.ts:2108-2113`;
  `markets-specialty.ts:1319-1329`).
- `settle_specialty_contract` posts to the ledger, consumes the lot and records
  `settledLotIds` (`markets-specialty.ts:1741-1904`).
