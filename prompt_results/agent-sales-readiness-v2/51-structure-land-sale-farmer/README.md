# 51 - The structure-land-sale farmer

Audit of one narrow sales/valuation lens: **structure sale settlement and land sales blocked under a growing crop**, played as a full 365-day season through the public tool surface.

- Persona: an AI agent running a land-and-structure farm for a year, trying to sell a structure and a parcel, checking the growing-crop block, computing gain and closing costs, and reconciling proceeds to cash and NAV.
- Probe convention: fixed seed `--seed 1` wherever runtime evidence is cited.
- Scope guardrail: land auctions, leasing income and field operations are touched only where a land/structure sale changes them. Home life and succession are out of scope.

## Evidence labels

| Label | Meaning |
|---|---|
| **source** | File/symbol evidence with its live-caller chain |
| **probe** | Fixed-seed dispatcher probe (`--seed 1`) run for this audit |
| **artifact** | Committed reference artifact (`docs/reference/scripted-year-baseline.json`) |

No fresh 365-day run was executed: the operator forbids test/compute-heavy runs for this re-run. The committed 365-day artifact is cited instead, and every runtime claim below comes from a short targeted probe (a few dispatcher calls), not from the test suite.

## Verdict

**Not ready to score.** Both tools are registered, reachable and settle real cash, and the growing-crop block is explicit for a whole-field stand. But the lens fails on three counts:

1. **Critical - structure build/sell is a money mint.** Building a barn for 2,000,000c and selling it for 2,410,000c repeats indefinitely with a hired contractor (+410,000c per cycle, probe). At opening, one grain-bin build/sell cycle turns 10,000,000c of cash into 17,067,000c (probe).
2. **High - the growing-crop block is bypassable.** A stand planted on a management zone is not seen by `sell_land`; the sale succeeds and destroys the crop (probe: whole-field refused with `rejectionCode: CROP_STAND_BLOCKS_SALE`, zoned `OK`).
3. **High - disposal does not dispose.** `sell_land` leaves leases, ponds, protected structures and land-enterprise enrollments bound to removed fields (probe: a pasture lease with 857,500c/year rent survives the sale), and `sell_structure` leaves the linked infrastructure asset behind (probe: rebuild returns `HARNESS_ERROR`). The NAV structure sub-bucket for registered infrastructure/manure facilities has no realization tool at all (probe: 665,000c of a 9,992,382c bucket).

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | broken (sales slice pruned; land tool undiscoverable) |
| 2 Structure sale | [stage-2-structure-sale.md](stage-2-structure-sale.md) | works at the call, broken economics |
| 3 Land sale tool | [stage-3-land-sale-tool.md](stage-3-land-sale-tool.md) | works (needs owned land first) |
| 4 Growing-crop block | [stage-4-growing-crop-block.md](stage-4-growing-crop-block.md) | partial (zoned stands bypass) |
| 5 Gain and costs | [stage-5-gain-and-costs.md](stage-5-gain-and-costs.md) | partial (closing costs live; loss basis lost) |
| 6 NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) | partial (main structures sell; infra/manure don't) |
| 7 Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | works (caller price ignored, not always rejected) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | partial (cash/NAV land; no 365-day structure evidence) |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
