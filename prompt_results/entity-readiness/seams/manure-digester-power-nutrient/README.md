# Manure → digester → power → nutrient seam — current-source audit (re-run)

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — feedstock gate, single digester/capital, flat annual biogas cash, uniquely id'd digestate lot, byproduct sale block, single-writer nutrient hand-off and the power-export lien gate are live. Residuals: no digester→export-meter linkage, nitrogen-only nutrient hand-off, and an advertised NAV delta that does not match scoring. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; flat revenue and capital are published constants. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, default opening (herd ≥ 100 head, powered farm, empty eligible field, no digester/inventory lots), horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/*.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher probe, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live chain (source-verified)

- `buildDigester` (`engine/diversified-enterprises.ts:908-996`) gates on `DIGESTER_MIN_HEAD=100` (`:258`), power availability (`:925-935`), one digester (`:937-939`), cash `DIGESTER_CAPITAL_CENTS=2,000,000` (`:283,940-955`), and writes a unique `DIGESTER-<year>-1` id plus a structure (`:956-987`).
- `settleBiogasRevenue` (`:999-1089`) pays `DIGESTER_ANNUAL_REVENUE_CENTS=1,000,000` once per year (`lastSettledYearIndex`, `:1012-1014`), mints `DIGESTATE-<digesterId>-<year>` with `10 kg/head × 2¢/kg` (`:1015-1017,1052,1065-1074`), and posts balanced ledger entries (`:1018-1051`).
- `applyDigestate` (`:1092-1201`) consumes the lot, debits `fertilizer`/credits `inventory`, and calls the single writer `applyNutrients(field.soil, { nitrogenKgHa })` (`soil.ts:637-646`).
- `byproductSaleGate('digestate')` returns `NOT_SELLABLE` with `enablingTool: 'apply_digestate'` (`diversified-enterprises.ts:298-322`), enforced in the shared market-system gate (`market-system.ts:1123-1131`), specialty (`markets-specialty.ts:940-949`) and direct (`market-channels.ts:345-353`) outlets.
- Power export: `sell_power_export`/`settle_power_export` (`tools/registry/diversification.ts:242-355`) call `powerExportLienBlock` (`:75-88`) which checks `lienSaleGuard` on `power_export` and every converted energy-site id, then `settlePowerExport` (`power-system.ts:464-549`) with state tariff and once-per-year sequence guard.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| SM-01 | High | No digester→power-export linkage: biogas settlement never credits the export meter and the lien gate does not cover the digester asset |
| SM-02 | Medium | `applyDigestate` applies nitrogen only, not the documented N/P/K |
| SM-03 | Medium | Advertised `digesterNavDeltaCents()` (200,000¢) is a pure constant that does not equal the actual scoring delta |
| SM-04 | Low | Byproduct sale gate covers the shared sale outlets found; no registered digester-lien sale path exists, so the "same lien gate" claim is only true for power export |

## Now-fixed (prior claims that no longer reproduce)

- “digester feedstock gate absent / multiple digesters / capital mint” — **resolved**: head, power, single-instance, cash and unique-id guards are live (`diversified-enterprises.ts:908-996`).
- “biogas payment not once-only” — **resolved**: `lastSettledYearIndex` guard (`:1012-1014`); digestate lot id is year-unique (`:1052`).
- “digestate can be sold as grain” — **resolved**: `byproductSaleGate` enforced in all owned sale outlets found.
- “nutrient hand-off uses a second writer” — **resolved**: `applyDigestate` calls `soil.ts#applyNutrients` (`:1173`).
- “power export ignores lien / caller price” — **resolved**: `powerExportLienBlock` + `settlePowerExport` ignore caller price/kWh (`diversification.ts:254-258,323-327`; `power-system.ts:464-549`).

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-feedstock-gate.md](stage-01-feedstock-gate.md) | PASS |
| 2 | [stage-02-annual-settlement.md](stage-02-annual-settlement.md) | PASS |
| 3 | [stage-03-digestate-inventory.md](stage-03-digestate-inventory.md) | PASS with SM-04 |
| 4 | [stage-04-nutrient-handoff.md](stage-04-nutrient-handoff.md) | PARTIAL (SM-02) |
| 5 | [stage-05-power-lien.md](stage-05-power-lien.md) | PARTIAL (SM-01) |
| 6 | [stage-06-recovery-year-boundary.md](stage-06-recovery-year-boundary.md) | NOT VERIFIABLE (SM-03) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** CLN-01 remains High/OPEN and SM-03 remains open; economics not runtime-probed.
- **Resolved since prior audit:** 2 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 2 finding group(s): CLN-01; SM-03.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
