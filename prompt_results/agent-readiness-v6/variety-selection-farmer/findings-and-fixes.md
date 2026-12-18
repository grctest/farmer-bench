# Findings and fixes — variety-selection farmer

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) →
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap) → **Medium** (partial mechanic, hidden state, material friction) → **Low**
(localized schema/document/helper drift).

| ID | Severity | Title | Evidence class |
|---|---|---|---|
| VS-03 | **High** | Variety premium/discount silently lost on 1-cent-per-unit seed SKUs | source-verified |
| VS-01 | **Medium** | Ranker takes no field or market destination; no persisted decision | source-verified |
| VS-04 | **Medium** | Late-season variety sell-out unreachable (demandIndex never supplied) | source-verified |
| VS-06 | **Low** | `resolveVarietyTraits().yieldPotentialFactor` computed but unused — dual authority | source-verified |

No Critical findings. VS-02 is resolved (below). Every finding has an exact file/symbol fix and a
positive and negative regression scenario. No source, test, catalog, config or `lat.md` file was
modified during this audit; fixes are proposals only.

---

## VS-03 — High — Variety premium/discount silently lost on 1-cent-per-unit seed SKUs

**Observation (source-verified).** In `order_input`, the variety premium and early-order
discount are applied to the **unit** price with whole-cent rounding:

```
src/farmbench/tools/registry/inputs.ts#inputsToolEntries (order_input) L243-262
  amount_cents: Math.max(1, applyPremiumMultiplier(product.base_price.amount_cents,
                                                   premiumPct - availability.discountPct))
src/farmbench/catalog/varieties.ts#applyPremiumMultiplier L169
  return Math.round(Math.max(0, baseCents * (1 + premiumPct / 100)));
```

Catalog seed products `seed-corn`, `seed-soybean`, `seed-sorghum`, `seed-sunflower`,
`seed-dry_bean`, `seed-sugar_beet` price at **1 cent/unit** (`catalog/data/products/seed.json`).
For `corn_full_110rm` (premium +6%), `Math.round(1 × 1.06) = 1`; for engine `corn-115rm`
(premium +12%), `Math.round(1 × 1.12) = 1`. The early extra discount (`varietyOrderAvailability`
`discountPct` up to 6-8%; `catalog/varieties.ts#varietyOrderAvailability` L206-220) is likewise
rounded away. The higher-yield genetics (1.06 factor, or 1.05 catalog) are therefore bought at
the base price, while the `seedCostCentsPerAcre` authority that would price the premium
(`catalog/varieties.ts#varietySeedCostCentsPerAcre` L142-156) is bypassed in catalog runs because
planting consumes real inventory (`registry-work-order-planting.ts` L1613-1617, L1668-1682).

**Why it matters (source-verified).** Variable fit is the persona's whole edge and its price.
A free +6% yield ceiling is an economically exploitable gap: the agent captures the upside of a
premium SKU without paying for it, and the early-order discount incentive is inert on the most
common row-crop seed units. This is *materially misleading* and *economically exploitable* → High.

**Exact fix (proposed).**
1. `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`order_input`, L243-262): stop
   pre-rounding the premium into `base_price.amount_cents`. Carry the selected variety's
   `premiumPct − discountPct` as an explicit order option (e.g. `varietyPremiumPct`) on the
   product passed to `placeInputOrder`.
2. `src/farmbench/engine/input-market.ts#placeInputOrder` (around L813-832, where
   `grossCostCents` and `costCents` are computed): apply the premium/discount to the **order
   total** after quantity, with a single integer-cent round:
   `varietyAdjustedCents = Math.max(1, Math.round(grossCostCents * (1 + premiumPct / 100)))`.
   Keep the `depositCents`, `costCents`, `valueCents` and ledger postings derived from that one
   number so there is one pricing authority.
3. Keep `seedProductIdForVariety(product.id, varietyId)` (identity) unchanged; the fix is price
   only. Optionally record `varietyPremiumPct` in `data` and echo it in `ignoredArgs`-style
   disclosure if a caller supplies a competing price.
4. Add the same total-level adjustment to the read-side quote
   (`src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`) so the displayed
   `unitPriceCents` and `depositCents` agree with what `placeInputOrder` settles.

**Regression scenarios (proposed tests, not run).**
- **Positive:** order 30,000 `seed-corn` seeds with `variety=corn_full_110rm` (+6% premium)
  on day 10 → `costCents` = `round(30,000 × 1 × 1.06 × earlyDiscountFactor)` > 30,000 and
  `depositCents` = 10% of that total; delivered inventory `valueCents` equals `costCents`.
- **Negative:** order the same seeds with an unknown variety → `UNKNOWN_ID`, no ledger change;
  order with a variety whose crop mismatches → `VALIDATION_ERROR`; confirm a caller-supplied
  `priceCents`/`premiumCents` cannot override the state-derived premium (echo in `ignoredArgs`).

---

## VS-01 — Medium — Ranker takes no field or market destination; no persisted decision

**Observation (source-verified).** `src/farmbench/engine/varieties.ts#rankVarieties(cropId,
remainingSeasonGdd, frostRisk)` L198-238 has no field or destination input. The public read
`observe.ts#get_variety_ranking` L1599, L1632-1650 accepts an optional `fieldId` and applies
`soilClassYieldMultiplier` **after** `rankVarietiesCanonical` sorts, so the multiplier rescales
all choices uniformly and cannot change their order. `get_market_offers` (observe.ts L1716-1767)
is a separate read with no crop filter. No caller writes a ranking/decision record: grep of
`rankVarieties|rankVarietiesCanonical` shows call sites only at `observe.ts` L1632 and
`registry-work-order-planting.ts` L1747 (advisory result), plus the definitions. The chosen
variety *is* persisted on the stand (`crop-completion.ts` L1117-1127) — it is the *decision
record and its field/destination rationale* that are absent.

**Why it matters.** The persona's advertised edge is ranking against **field stress and market
destination** each season. The tool layer provides field class only, and the agent must join
compaction/stone/lime and destination prices manually; nothing persists why a choice was made.
This matches the prompt's still-open note and is a *partial mechanic / hidden state* → Medium.

**Exact fix (proposed).**
1. Extend `src/farmbench/engine/varieties.ts#rankVarietiesCanonical` input with optional
   `fieldId` and `marketDestinationId`/`destinationPriceCents`; thread a bounded
   `soilGradingQualityFactor`-style field-stress factor (compaction, stone, lime) and a
   destination premium into `expectedYieldFactor` **before sorting**, so ordering can change.
2. In `observe.ts#get_variety_ranking`, replace the post-sort scalar multiply (L1644-1650) with
   the engine-level field/destination inputs and publish which destination was used.
3. Persist the chosen decision: add an optional `varietyDecision` seam (crop, fieldId,
   destination, chosen id, ranked alternatives, day/year, basis) written by
   `plant_field`/`createPlantingWorkOrder` and validated by
   `engine/state/invariants.ts#assertStateInvariants`; expose it on `get_field_status`.
   Keep the market-destination premium advisory unless a signed specialty/malting contract
   actually pays it (single settlement authority).

**Regression scenarios.**
- **Positive:** two fields of different soil class + compaction and two destinations (commodity
  elevator vs malting contract) produce different top-ranked varieties and a persisted
  `varietyDecision` that survives the next tick and the year boundary.
- **Negative:** unknown `fieldId`/destination or a malformed price → `UNKNOWN_ID`/
  `VALIDATION_ERROR` with no decision written; a call with no destination falls back to the
  current behavior (no crash, no invented premium).

---

## VS-04 — Medium — Late-season variety sell-out unreachable

**Observation (source-verified).** `catalog/varieties.ts#varietyOrderAvailability` L188-221
computes `available = availableUnits > 0 && !(demandIndex ≥ 0.95 && orderDay > 120)` and an
early-window `discountPct` from `demandIndex`. Both `order_input` call sites pass only
`{ varietyId, orderDay }` (`inputs.ts` L232-235 and L480-483), so `demandIndex` defaults to 0.5
and `availableUnits` to `+Infinity`. The sell-out branch is unreachable and the returned note
"late order: limited SKU availability and higher price" is never accompanied by unavailability.
The discount is derived from a constant 0.5 demand rather than state (and is itself rounded away
for 1c units — see VS-03).

**Why it matters.** An advertised availability/timing mechanic is dead and its note is
materially misleading → **Medium** (partial mechanic / hidden state).

**Exact fix (proposed).**
1. In `inputs.ts#order_input` (L232-235, L480-483), derive `demandIndex` from persisted state —
   e.g. `uniform(context.seed, 'markets', state.clock.day, 'variety_demand:'+varietyId, 0)`
   or a catalog/SKU demand field — and pass `availableUnits` from the product's stock seam
   (`state.extendedSystems.inputMarket.stock` already exists, used in `placeInputOrder` L676-681).
2. Use the **same** derived demand and stock in both the pre-check (L232) and the result echo
   (L480) so the agent sees the same decision the gate enforces.
3. Allow a caller `demandIndex`/`availableUnits` only as an *advisory* read on
   `market-input-quote`; the order path must derive it from state (echo caller keys in
   `ignoredArgs`).

**Regression scenarios.**
- **Positive:** with `demandIndex ≥ 0.95` after day 120 (fixed seed), ordering that SKU returns
  `STOCK_OUT` with the published note; before day 60 the early discount applies and is visible
  in `costCents`.
- **Negative:** with low demand and positive stock, ordering succeeds and no `STOCK_OUT` is
  emitted; a caller-supplied `demandIndex` cannot force availability (echoed as ignored).

---

## VS-06 — Low — `resolveVarietyTraits().yieldPotentialFactor` computed but unused

**Observation (source-verified).** `engine/crop-completion.ts#resolveVarietyTraits` L416-457
returns `yieldPotentialFactor` from the catalog row or engine table, but its only live caller
(`applyPlantCompletion`, L869) uses `coldTolerance`, `droughtTolerance` and
`diseaseResistance`; the yield multiplier comes solely from
`effectData.varietyYieldFactor` (L1065), which `createPlantingWorkOrder` computes separately
(`registry-work-order-planting.ts` L810-825). The two currently agree, but they are two
authorities for the same concept.

**Why it matters.** Localized helper drift / latent double-source; not a current wrong number →
**Low**.

**Exact fix (proposed).** Make `effectData.varietyYieldFactor` the single authority and have
`resolveVarietyTraits` stop returning `yieldPotentialFactor` (or assert parity via a pure check
invoked at planting completion). If kept, document `yieldPotentialFactor` as advisory-only in
`lat.md/enterprise-economics.md` with `settlementInput: false`.

**Regression scenarios.**
- **Positive:** planting a catalog and an engine variety yields the same `varietyYieldFactor`
  from the stand as from `resolveVarietyTraits`.
- **Negative:** a deliberately mismatched catalog row cannot silently change realized yield
  without changing the persisted stand factor.

---

## Resolved since prior audit (historical)

The target folder contained **no prior report file** when this audit started; the prompt's
"Current implementation notes (post-remediation)" are treated as **historical** leads only. Both
were re-derived from current source (source-verified):

- **VS-02 — resolved.** Prior claim: `plant_field`/`bindRunnableCropWorkOrder` lacked auto-binding
  with a queue fallback. Current source confirms resolution:
  `registry-work-order-planting.ts#createPlantingWorkOrder` calls
  `maybeActivateCropWorkOrder(..., { requireRunnable: true })` (L1661-1663);
  `registry-work-orders.ts#activateCropWorkOrderCore` routes the no-resource case to
  `bindRunnableCropWorkOrder` (L2677-2686); `registry-work-order-zones.ts#bindRunnableCropWorkOrder`
  loops free machines × operators and queues on `phase_capacity` when the fleet is busy,
  returning `NO_CAPABLE_EQUIPMENT` only when no delivered machine exists (L477-525). Verified;
  not re-probed at runtime.
- **VS-01 — partially addressed.** Prior claim: `get_variety_ranking` did not accept a field.
  Current source confirms the tool now accepts `fieldId`/`field_id` and applies the field's
  soil-class yield multiplier (`observe.ts` L1599, L1620-1630, L1644-1650). The engine-level
  ranking still takes no field/destination input and no decision is persisted, so VS-01 remains
  open at Medium (above). Verified; not re-probed at runtime.

No other historical finding IDs were available to re-check.
