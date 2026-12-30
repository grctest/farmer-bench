# Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What is proven to settle (`runtime-probed`, seed 1)

| Seam | Evidence | Lands in |
|---|---|---|
| PHI downgrade | `sell_spot` on the PHI lot: revenue 2,815,200 vs 3,312,000 control; cash delta 2,808,162 vs 3,303,720; NAV delta −503,032 vs −8,267 | cash (ledger `crop_sales`), NAV |
| Wet-held mycotoxin | `sell_spot` wet lot: 333,757 vs 458,850 dry; sample grade 391 vs 460; scale shrink + drying fee | cash, drying expense |
| Violation inspection | `inspectionLotteryNight` with probability 1: `fineCents: 5000`, notice `INSPECTOR fined a spray_label violation (5000c)`, regulator reputation hit | cash (`fines`), `reputation.regulator` |
| Detection over a year | `runDetectionSweep` 365 days / 20 planted `spray_label` / 10%: 842 inspected/fined, 5,512,500 c total | cash, regulator standing |
| Caller price rejection | `sell_spot` with `price` / `priceCentsPerUnit`: `INVALID_SALE` / `CALLER_PRICING_IGNORED` | prevents minting |
| Residue lab | traceable clean lot: 1,500 c fee posted and persisted result; untraceable failure: 30,000 c fine + 1,500 c fee posted | cash (`professional_fees`, `fines`), persisted lot state |

## What does *not* land

- **Residue-test rejection of a lawful sale**: unreachable for traceable saleable lots (see [06-residue-test.md](06-residue-test.md)); the `RESIDUE_REJECTED` sale response, the 30,000 c fine at sale and the `livestock_buyer` −10 standing dock never trigger on a normal path.
- **Grain traceability**: not a gate at `sell_spot`; a bare corn lot sold at full price, so incomplete lineage has no acceptance or price consequence for crops ([05-traceability.md](05-traceability.md)).
- **Held-lot NAV**: `sample`/PHI lots keep their book `valueCents` (3,312,000 in both probe arms) and are carried at par in `state.inventory` NAV until a sale occurs. `refusedLotNavHaircutCents` only haircuts refused/unsound lots, not `sample` ([findings-and-fixes.md](findings-and-fixes.md) F-04).

## 365-day season status — blocker

A full 1,460-tick dispatcher season was **not** executed. Measured cost on this machine:

- `createRun({ seed: '1' })`: ~635 ms.
- `advance_one_day` from day 1 morning: **15,349 ms** (second measurement 17,348 ms in the wet-clock probe).
- Extrapolated 365-day dispatcher season: ≈ 93 minutes (1,460 ticks ≈ 90–95 min), matching the ~2.75 s/tick observation in the sibling audit `13-grain-grade-haircut-farmer`.

Mitigations actually run instead:

1. Deterministic seed-1 dispatcher state harnesses for PHI harvest, wet-held sale, traceability and residue-lab paths (each `createSession` + `invokeTool` on the real engine state).
2. One real `advance_one_day` tick to confirm the wet-holding clock advances (0 → 24 h; risk 43.2) inside the live phase/tick loop.
3. A recorded `spray_label` violation pushed through the real `createFinanceSystem` night pass to confirm the fine and reputation effect.
4. `runDetectionSweep` over 365 simulated nights for the inspection-lottery economics.

## Verdict for this stage

**Mechanics settle real money for PHI and mycotoxin; residue rejection and grain traceability are cosmetic/dead; the full-year dispatcher run is blocked by tick cost.**

- The value does land in cash, ledger expense, held-lot persistence and regulator/buyer standing on the paths that are reachable.
- The agent-facing consequence chain is not fully closed for residue and crop traceability.

## Evidence classes

- `runtime-probed`: all figures above.
- `source-verified`: caller chains and constants in the linked stage files.
