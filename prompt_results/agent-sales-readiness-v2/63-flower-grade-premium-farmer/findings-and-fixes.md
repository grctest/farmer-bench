# Findings and fixes - 63 flower grade premium

Severity counts: **High 0 / Medium 4 / Low 3**. Source-verified from the current tree; no
dispatcher probe was run (`--seed 1` intended, not executed), so no runtime ledger delta
is claimed.

Defect classes ranked separately: mint defect, inert gate, dead/missing driver,
notice-only gate, silent default, caller-supplied authority.

---

## F63-01 - Medium - Latent mint defect: `_downgraded` label inverts the florist haircut

`contaminationDowngrade(grade, input['contaminated'] === true)`
(`src/farmbench/tools/registry/markets-specialty.ts:1268-1271`) stamps
`<grade>_downgraded`. That label is absent from `GRADE_DISCOUNTS`
(`src/farmbench/engine/grade-discounts.ts:21-65`), so `gradeDiscountRate`
(`src/farmbench/engine/market-sale-paths.ts:380-382`) falls to
`DEFAULT_GRADE_DISCOUNT` 0.05. For a `florist_c` lot that is a 5% haircut instead of 22%,
and instead of 65% for a cull - the "downgrade" prices better than the grade it came from.
The `contaminated` key is not declared in the tool schema, so the closed Ajv schema
rejects it today (`runner/tool-validation.ts:286-351`); the branch is live code with a
caller-shaped trigger, not a reachable public path. The same fallback is documented for
grain at `src/farmbench/engine/elevator.ts:317-330`.

Live-caller chain: `settle_specialty_contract` -> `contaminationDowngrade` ->
`settledLotPriceCents({grade})` -> `qualityAdjustedPriceCents` -> `gradeDiscountRate` ->
`DEFAULT_GRADE_DISCOUNT`.

Fix: resolve the downgraded label to `worstGrade([baseGrade, 'cull'])` (or carry the base
grade alongside the label) before pricing, and add `_downgraded` handling that can never
price above the base grade. Do not add a `_downgraded` table row.

---

## F63-02 - Medium - Dead helper with a latent silent default: `flowerLotGrade`

`src/farmbench/engine/flower-quality.ts#flowerLotGrade` (:225-230) has zero callers in
`src/farmbench/`. It returns `${cropId}:${grade}` (e.g. `cut_flowers:florist_a`), a label
that is not a `GRADE_DISCOUNTS` key, so any future caller would silently price it at the
5% default instead of the florist rate. That is the exact "two labels, one table" drift
the brief warns about.

Fix: delete the helper, or make it return the bare grade and add the crop id as a separate
field.

---

## F63-03 - Medium - Forked grade authority: specialty settlement reads `lot.grade` only

`settle_specialty_contract` builds its grade from `lot.grade`, defaulting to `grade_1`
when absent (`markets-specialty.ts:1261-1271`), then re-checks the florist ladder
(:1126-1147). The canonical flower authority is `persistedFlowerSaleGrade`
(`flower-quality.ts:240-255`), which also reads the persisted `flowerQuality` snapshot and
floors to `cull`; the direct channel uses it (`market-channels.ts:142-199`). A finished
flower lot whose grade lives only in the snapshot is therefore rejected with
`UNACCEPTED_GRADE` on the specialty path even though it prices on the direct path, and a
non-florist programme with a missing lot grade silently prices at the uncapped `grade_1`.

Fix: for flower lots use `persistedFlowerSaleGrade(lot)`; never default a missing grade to
`grade_1`.

---

## F63-04 - Medium - Inert interaction: standing does not reach the florist contract or demand path

`directPremiumPct`/`directSalePriceCents` (`direct-channels.ts:92-113`) are live in
`sell_direct` (`market-channels.ts:1189-1192`) with write-back (:1086-1118). But the florist
specialty settlement (`markets-specialty.ts:1363-1417`) never reads standing, and the
florist-demand settlement (`flower-enterprise.ts:508-558`) never reads it either; neither
path moves standing on delivery or miss. The apiary analog
(`apiary-quality.ts#buyerStandingPriceMultiplier` :483-495, caller
`registry-livestock-bees-actions.ts:1665`) shows what a live standing-to-price path looks
like.

Fix: feed the buyer's standing into the florist contract premium and the demand price, and
apply the direct-channel standing delta on delivery/miss.

---

## F63-05 - Low - Provenance conflation: `cull` is a shared generic key

`FLOWER_GRADES` ends in `cull` (`flower-contract.ts:33-38`), not `florist_cull`, and
`GRADE_DISCOUNTS['cull'] = 0.65` (`grade-discounts.ts:64`) is a generic key that other
enterprises can also emit. The flower provenance of a cull haircut is not distinguishable
from any other cull in the table. The prompt's expected symbol does not exist; this is a
naming/provenance issue, not a missing rate.

Fix: add a `florist_cull` alias with an explicit comment, or namespace flower grades.

---

## F63-06 - Low - Silent default: unknown flower-like grades price as "slightly suspect"

`gradeDiscountRate` returns `DEFAULT_GRADE_DISCOUNT` (0.05) for any label not in the table
(`market-sale-paths.ts:380-382`). Channel filters and `persistedFlowerSaleGrade` normally
prevent an invalid flower label from reaching pricing, but a direct `settledLotPriceCents`
call with a typo'd grade (or the compound label from F63-02) silently prices instead of
failing. The brief treats silent fallbacks as the primary mint risk in this lens.

Fix: for flower product ids, assert `isFlowerGrade(grade)` before pricing and reject
otherwise.

---

## F63-07 - Low - Discoverability: the crop guide hides the florist programme

`src/farmbench/tools/registry/observability.ts:1814-1819` filters
`SPECIALTY_PROGRAMME_TERMS` by `terms.programmeId.includes(crop.id)`; `florist_recurring`
does not contain `cut_flowers`, so the flower crop guide lists no specialty programme
although `allowedCropIds` accepts the crop.

Fix: filter by `allowedCropIds`.

---

## What already works (not findings)

- The four florist haircuts are in the canonical table, monotonic, with no second table
  (`grade-discounts.ts:58-64`; `market-sale-paths.ts:368-369, :725-733`).
- Grade is stamped from stand state at harvest and only downgraded by Night decay
  (`crop-quality.ts:873-903, :1240-1320`).
- `persistedFlowerSaleGrade` is fail-closed (snapshot fallback, then `cull`).
- Caller `grade`/price/premium marks are echoed as ignored on the direct and specialty
  paths (`market-channels.ts:919-928`; `markets-specialty.ts:1328-1383`).
- Booked lot value can only reduce the graded quote (`market-sale-paths.ts:674-700`).
- `sell_direct` florist channel is capacity-limited, labour-charged and writes standing
  (`market-channels.ts:930-1120`).
