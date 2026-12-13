# Findings and fixes - oilseed sunflower buyer

Severity counts: **High 0 / Medium 1 / Low 3**. Source-verified from the current tree; no
dispatcher probe was run (`--seed 1` intended, not executed), so no runtime ledger delta is
claimed.

Defect classes ranked separately: mint defect, inert gate, dead/missing driver,
notice-only gate, silent default, caller-supplied authority.

---

## F65-01 - Medium - Unit-naive failed-lot discount zeroes a pounds oilseed lot

`identityPreservedSettlementCents` (`src/farmbench/engine/specialty-contracts.ts:358-377`)
subtracts `FAILED_LOT_DISCOUNT_CENTS_PER_BU` (40c, :330) from `commodityPriceCentsPerBu`
through `failedLotPriceCents` (:333-347) without regard to the unit. For sunflower the
engine quote is c/lb (25), so a failed lot prices `max(0, 25 - 40) = 0` instead of the
documented commodity-less-discount price. On the live `settle_specialty_contract` path a
failed identity gate is rejected earlier (`IDENTITY_GATES_FAILED`,
`src/farmbench/tools/registry/markets-specialty.ts:1166-1236`), so the branch is latent
there, but the helper is exported through the public API and would zero any lb-quoted lot
in a future caller.

Live-caller chain: `markets-specialty.ts:1384-1389` -> `identityPreserve dSettlementCents`
-> `failedLotPriceCents`; public export `src/farmbench/public/engine.ts:568`.

Fix: make the discount unit-aware (divide the per-bushel discount by
`oilseedLbPerBushel(cropId)` for pounds lots) or take a per-unit discount argument.

---

## F65-02 - Low - Caller `unit` is silently dropped instead of echoed

`unit` is in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:1290`),
so it is declared on generated sale schemas and the default argument policy treats it as
provisionally honoured (`src/farmbench/runner/tool-validation.ts:157-183, :286-351`).
`sell_direct` never reads it (the unit comes from the catalog) and its `ignoredArgs` echo
list covers only price aliases plus `grade`/`gradeId`
(`src/farmbench/tools/registry/market-channels.ts:919-928`). A forged `unit: "bu"` is
accepted without feedback. No mispricing results, but the brief requires caller aliases to
be reported rather than silently accepted.

Fix: echo `unit` (and any other declared-but-unread common key) in the sale handler's
`ignoredArgs`, or drop it from the migration vocabulary.

---

## F65-03 - Low - Split unit provenance: sunflower's profile has no `unit` field

`DEFAULT_PRICE_PROFILES.sunflower` (`src/farmbench/engine/markets.ts:376-383`) carries no
`unit`, unlike the flower profiles (:438-454). The `lb` unit resolves only through
`MARKET_PRICE_UNITS` (:311-315) in `marketPriceUnit` (:324-336), whose final fallback is
`bu`. A new pounds-quoted crop added without a map entry would silently inherit a bushel
unit.

Fix: declare `unit: 'lb'` on the sunflower profile and require an explicit unit for every
non-bushel crop.

---

## F65-04 - Low - `sunflower_oil` has no `allowedCropIds`, so crop scoping is a no-op

`SPECIALTY_PROGRAMME_TERMS` sunflower_oil row (`specialty-contracts.ts:849-873`) omits
`allowedCropIds`; `specialtyProgrammeAcceptsCrop` (`:1136-1145`) returns true when the list
is absent, and the specialty tool's unit/scope gate only runs for florist or flower lots
(`markets-specialty.ts:1098-1125`). A non-sunflower lot is stopped only by the seed-SKU
identity gate, not by an explicit crop scope.

Fix: add `allowedCropIds: ['sunflower']` to the programme and check the programme crop
scope for every persisted programme, not just flower ones.

---

## What already works (not findings)

- The `sunflower` crop (25c/lb, 2,200 lb/ac), its oilseed handling profile (28-32 lb/bu),
  the `sunflower_flowers` crop, the `oil_crush` buyer channel and the florist/cull bunch
  channels are all loaded and routed.
- `oilseedLbPerBushel` has live callers in harvest, drying, storage, spot and direct sale.
- Units cannot leak between the oilseed and ornamental outlets (explicit
  `UNIT_MISMATCH` guards and no crop alias).
- Caller price aliases are echoed as ignored and the engine quote is authoritative.
- Harvest/sale settle real inventory and cash, with standing write-back.
