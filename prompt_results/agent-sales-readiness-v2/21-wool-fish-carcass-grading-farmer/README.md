# Wool, fish and carcass grading — agent-readiness audit

Lens: lot grades and dressing yields set animal-product value; check which
products and grading paths actually exist. Persona: an AI agent running one
fixed-seed 365-day season through the public tool surface (no live model
provider).

**Verdict: READY-WITH-GAPS.** Wool, carcass and fish outlets all exist and price grade from state: wool at `WOOL_CENTS_PER_LB × gradeMultiplier`, fish through its sole outlet with a grade multiplier, and meat through processor acceptance with dressing yield. The gap: fish is not a catalog product, so it bypasses the generic sale paths and can only be sold through `sell_fish`.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Animal-product lots, grades and yields are readable. |
| 2 | Product existence | [02-product-existence.md](02-product-existence.md) | Wool/carcass are catalogued; fish is minted ad hoc. |
| 3 | Wool price | [03-wool-price.md](03-wool-price.md) | `WOOL_CENTS_PER_LB` reaches two settlement paths. |
| 4 | Fish grade | [04-fish-grade.md](04-fish-grade.md) | Grade at harvest prices the sole fish outlet. |
| 5 | Grade multipliers | [05-grade-multipliers.md](05-grade-multipliers.md) | The table is consumed through `gradeMultiplier`. |
| 6 | Processor acceptance | [06-processor-acceptance.md](06-processor-acceptance.md) | Rejection refuses before head/value removal. |
| 7 | Dressing yield | [07-dressing-yield.md](07-dressing-yield.md) | Weight × dressing share × grade price. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash posts; no committed yield probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
