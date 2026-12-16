# 65 - The oilseed-sunflower-buyer farmer

Audit of the oilseed lens: `sunflower` sold in pounds to oil manufacturers, ornamental `sunflower_flowers` bunches kept separate.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention and "no runtime ledger delta measured" where a probe would appear.

## Verdict

Works: sunflower is a pound-quoted oilseed (25 c/lb catalog base, 30 lb/bu handling basis); harvest and drying convert through `oilseedLbPerBushel`; market channels declare `unit_by_crop: sunflower: lb` including an `oil_crush` buyer; the florist channels list only `sunflower_flowers`; the shared unit gates refuse a pound lot at a bunch channel (and vice versa); grade comes from the lot with the crop's own test-weight band; caller price/unit aliases are ignored. Low issues: the 25 c/lb profile literal is a low-confidence fallback, and the oil-crush premium is a catalog label, not a separately modelled buyer term.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Oilseed lot units | [stage-2-oilseed-lot-units.md](stage-2-oilseed-lot-units.md) | works |
| 3 Oil-manufacturer buyer | [stage-3-oil-manufacturer-buyer.md](stage-3-oil-manufacturer-buyer.md) | works |
| 4 Unit leakage guard | [stage-4-unit-leakage-guard.md](stage-4-unit-leakage-guard.md) | works |
| 5 Grade truth | [stage-5-grade-truth.md](stage-5-grade-truth.md) | works |
| 6 Caller-price rejection | [stage-6-caller-price-rejection.md](stage-6-caller-price-rejection.md) | works |
| 7 Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
