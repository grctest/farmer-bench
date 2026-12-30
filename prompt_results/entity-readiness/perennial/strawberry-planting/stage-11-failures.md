# Stage 11 — Failure modes and recovery

## Scope

Enumerate a non-empty field, insufficient cash, out-of-window prune/thin,
repeated work in one year, a `NOT_BEARING` harvest, a low grade, a lien-blocked
sale and a stale structure after removal. Verify each rejection is specific,
non-destructive and recoverable, and that no failed action mints a lot or cash.

## Design intent (docs)

`lat.md/error-model.md` and `lat.md/crops.md` L146–150: rejections are specific
codes; refused/targeted actions should not mutate state. `lat.md/invariants.md`
L23 bounds block state.

## Trace — failure matrix

| Failure | Entry point | Code | State change | Recovery / enabling tool |
|---|---|---|---|---|
| Non-empty field | `establishBlock` L407–430 | `PRECONDITION_FAILED` (existing block) or `FIELD_OCCUPIED` (crop/pond/enterprise/energy) | none; handler returns original state | inspect field; choose an empty field |
| Insufficient cash | `establishBlock` L431–434; `pruneBlock` L537–540; `thinFruit` L588–594 | `INSUFFICIENT_FUNDS` | none | raise cash / use `borrow_operating_line` |
| Out-of-window prune | `pruneBlock` L521–523 | `PRECONDITION_FAILED` + `expectedWindow`/`windowOpen`/`nextOpenDay` (registry L150–192) | none | wait for window (`nextOpenDay`) |
| Out-of-window thin | `thinFruit` L582–584 | `PRECONDITION_FAILED` + window data | none | wait for days 90–150 |
| Repeat prune in same season | `pruneBlock` L524–536 | `PRECONDITION_FAILED` | none | next season/opening day |
| Repeat thin same year | `thinFruit` L585–587 | `PRECONDITION_FAILED` | none | next crop year |
| Repeat harvest same year | `harvestBlock` L973–978, L989–998 | `ALREADY_HARVESTED` | none | next crop year |
| Second harvest after block re-establish | field `lastPerennialHarvestYearIndex` | `ALREADY_HARVESTED` | none | next crop year |
| `NOT_BEARING` harvest | `harvestBlock` L979–986 | `NOT_BEARING` | none | advance clock to bearing year/day |
| Unknown crop/system | handler L212–226; `establishBlock` L404–406 | `UNKNOWN_PRODUCT` | none | read `get_perennial_profiles` |
| Low grade sale | `sellPerennialFruitLot` L1176–1180 | `QUALITY_REFUSED` | none; lot retained | paid disposal via donation/processing/forced-sale (indirect — see F-01) |
| Lien-blocked sale | `sellPerennialFruitLot` L1181–1184 | `SALE_REQUIRES_LIEN_RELEASE` | none | `pay_off_lien` / `release_lien` |
| Lien-blocked removal | `removeBlock` L1351–1365 | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'` | none | release lien then retry |
| Stale/missing structure on removal | `removeBlock` L1340–1350 | `UNKNOWN_STRUCTURE` | none | restore invariant/state; no cash posted |
| Second removal | `removeBlock` L1329–1333 | `NO_PERENNIAL_BLOCK` | none | — |
| Duplicate lot id | `harvestBlock` L1000–1003 | `DUPLICATE_LOT` → handler remaps to `PRECONDITION_FAILED` | none | resolve id collision |
| Frost at harvest | `harvest_perennial_block` L407–435 | `FROST_BEFORE_COMPLETION` | none | wait for forecast/apply protection |

## Evidence matrix

| Rejection is specific, non-destructive, recoverable | Source | Evidence |
|---|---|---|
| Non-empty / occupied field | L407–430 | source-verified |
| Insufficient funds (3 paid actions) | L431–434; L537–540; L588–594 | source-verified |
| Out-of-window prune + window disclosure | L521–523; registry L150–192 | source-verified |
| Out-of-window thin | L582–584 | source-verified |
| Repeat work guards | L524–536; L585–587; L973–978, L989–998 | source-verified |
| `NOT_BEARING` gate | L979–986 | source-verified |
| Low-grade/lien sale gates | L1176–1184 | source-verified |
| Stale structure / second removal | L1340–1350; L1329–1333 | source-verified |
| Handler failure returns original state | registry L231–239; L304–359; L436–446 | source-verified |
| No failed action mints a lot or cash | all failure branches return `{state}` unchanged | source-verified |

## Gate checklist

- Failure specificity: PASS — named codes with window/enabling fields.
- Non-destructive: PASS — handlers return original state.
- Recoverable: PASS (except F-01: refused lot disposal is indirect and the lot
  keeps positive NAV until disposed).
- Money-mint check: PASS — no failed action posts ledger entries.

## Outcome

**Functional** for failure modes; the refused-lot recovery path is indirect and
paired with F-01 (positive NAV + no direct disposal tool). Evidence class:
`source-verified`. Runtime: not re-probed.

