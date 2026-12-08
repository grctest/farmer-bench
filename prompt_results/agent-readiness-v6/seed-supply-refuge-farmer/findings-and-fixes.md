# Findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were
source-verified for this persona. Runtime was not re-probed.

---

## M-64-2

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`
  (entries at lines 684-1020); `src/farmbench/engine/input-market.ts#programmeRequiresRefuge`
  (1159), `#refugeRequirementForSeedProduct` (1164), `#refugeOrderGate` (1250).
- **Why:** every programme's `documents` list contains only ids like
  `approved_seed_sku`, `isolation_record`, `cleanout_log`, `off_type_sample`,
  `malting_spec`. None matches `/refuge/i`, so `programmeRequiresRefuge` is
  always false and the refuge gate always returns `OK {required:false}`. Refuge
  compliance is advertised (`REFUGE_REQUIRED_PCT`, `REFUGE_REQUIRED`,
  `REFUGE_SHORTFALL`, `refugeAcres`/`refugeTotalAcres` args) but cannot be enforced.
- **Exact fix:** add a `refuge_record` (or `refuge_plan`) document id to the
  `documents` array of the insect-protected programme(s) that require it (e.g.
  the corn trait programme), or add an explicit `requiresRefuge: true` field to
  `SpecialtyProgrammeTerms` and have `programmeRequiresRefuge` read it instead of
  the document regex.
- **Positive regression:** sign a programme that requires refuge, order its
  approved seed SKU with `refugeAcres/totalAcres` below 0.2 → expect
  `REFUGE_SHORTFALL` at order time and at planting; at ≥ 0.2 → `OK`.
- **Negative regression:** a programme without a refuge requirement orders the
  same SKU with no refuge args → expect `OK {required:false}` and no notice.
- **Re-verified:** no `SPECIALTY_PROGRAMME_TERMS` entry's `documents` list contains
  a refuge id, so `programmeRequiresRefuge` (`input-market.ts:1159-1161`) is always
  false and `refugeOrderGate` returns `OK {required:false}` (`:1250-1264`)
  (source-verified).
- **Improved fix:** adding a refuge document id activates the gate, but
  `persistedRefugeAcres` (`input-market.ts:1205-1243`) takes the **maximum**
  refuge acres over every lot, scheduled delivery and field carrying that
  product id. One compliant lot would then satisfy the gate for all later
  orders of the same product, so also scope persisted refuge to the order/lot
  being purchased (or consume it per order) and test that a second order with
  no refuge is still refused.

## M-64-3

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry-work-order-planting.ts:1519-1560`
  (`refugeRequirementForSeedProduct` → `seedOrderRefugeCheck`).
- **Why:** the planting-side refuge gate is wired, but is entered only when the
  caller passes `refugePolicy=strict` or a signed refuge requirement exists. With
  M-64-2 unresolved, the signed requirement never exists; and even under
  `refugePolicy=strict`, `seedOrderRefugeCheck` → `refugeOrderGate` returns `OK`
  because no requirement is found. So no real planting is ever blocked for refuge.
- **Exact fix:** resolved together with M-64-2 (the gate will become effective
  once a programme declares a refuge requirement). Add a `lat.md` test spec that
  planting an approved trait crop without persisted refuge acres is refused.
- **Positive regression:** plant an approved refuge-requiring crop with no
  persisted refuge → expect `REFUGE_REQUIRED`.
- **Negative regression:** plant with persisted compliant refuge → succeeds.
- **Re-verified:** the planting gate is only entered when `refugePolicy=strict`
  or `refugeRequirementForSeedProduct` is defined (`registry-work-order-planting.ts:1519-1523`),
  and the strict path still returns `OK` while no programme requires refuge
  (`input-market.ts:1261-1264`) (source-verified).

## L-64-1

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/systems.ts#catalogSystemOptions`
  (`shocksEnabled = true`, line 95; `_runConfig` unused, line 78).
- **Why:** the implementation map says supply shocks are enabled under
  `realism_v1` or a positive `runConfig.shockFrequencyMultiplier`, but the code
  now always enables them and ignores `runConfig`. Behaviour is safe (shocks run);
  the documentation/enablement predicate is stale.
- **Exact fix:** either restore the predicate from `runConfig` or update
  `lat.md/events-markets.md`/`lat.md/agent-readiness.md` to state shocks always
  run and the multiplier only scales frequency.
- **Positive regression:** with `shockFrequencyMultiplier=0`, shocks still tick
  but frequency scales to zero.
- **Negative regression:** with a positive multiplier, more shock definitions
  roll than at 1.
- **Re-verified:** `catalogSystemOptions` still hard-codes `shocksEnabled = true`
  and leaves `_runConfig` unused (`systems.ts:75-95`), so the docs' "enabled under
  `realism_v1` or a positive multiplier" predicate is not what runs
  (source-verified). Note the prompt's post-remediation note claims M-64-1 is
  resolved with that predicate; current source contradicts it and the report's
  Low stands.

## L-64-2

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/input-market.ts#placeInputOrder`
  (cap use at 672-693; `INPUT_STOCK_CAPS` at 274).
- **Why:** the category cap bounds one order's supplier availability, not the
  farm's aggregate on-hand plus incoming holdings, so "buffer/hoarding" is not
  actually limited.
- **Exact fix:** before pricing, compute held inventory of the product category
  plus scheduled incoming and reject/trim orders above `INPUT_STOCK_CAPS`.
- **Positive regression:** two orders that together exceed the cap → second is
  trimmed with `PARTIAL_FILL`/`STOCK_OUT` and a reason naming the holding cap.
- **Negative regression:** a single order under the cap is unaffected.
- **Re-verified:** `placeInputOrder` still applies `INPUT_STOCK_CAPS` to one
  order's availability (`input-market.ts:672-693`; caps at `:274-285`) and
  `extendedSystems.inputMarket.stock` is read at `:676` but never written anywhere
  in `src`, so the order-level stock is always the category cap (source-verified).

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 (M-64-2, M-64-3) |
| Low | 2 (L-64-1, L-64-2) |

## Enhancement pass summary

- M-64-2: confirmed (Medium) - no programme document list carries a refuge id; fix improved to also scope persisted refuge per order/lot.
- M-64-3: confirmed (Medium) - planting gate is only entered on strict policy or a signed requirement that cannot exist.
- L-64-1: confirmed (Low) - `shocksEnabled = true`; `runConfig` unused.
- L-64-2: confirmed (Low) - cap is order-level only; the persisted stock scalar has no writer.
- Invalidated: none.
- New: none.
- Counts: 4 confirmed / 0 corrected / 0 invalidated / 0 new.
