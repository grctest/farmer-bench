# Stage 8 - Profit, invariants and repeatability

**Verdict: Partially functional.**
**Evidence class: source-verified arithmetic; no runtime probe was performed.**

## Question

Can a fixed-seed digester year be reconciled through 2,000,000c capital, 1,000,000c flat revenue and digestate value, and does a second year persist state and settlement history with invariants holding?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Capital / resale / liability | 2,000,000 / 1,200,000 / 200,000c (`diversified-enterprises.ts:287`, `:1188`, `:1122-1124`). |
| Annual cash | `+1,000,000` flat (`:1238-1255`) `- digestateValue (head x 10 x 2)` `- digestateCost (head x 10 x 1)` (`:1256-1301`). |
| Digestate asset | `+head x 10 x 2` inventory (`:1317-1326`), consumed on application. |
| Once keys | `digester-capital:`, `decommission-book:`, `biogas-settlement:`, `decommission-discharge:`. |
| Invariants | `assertDiversifiedState` digester checks (`invariants-extra.ts:303-331`); ledger balance through `runTick`. |
| Year boundary | `lastSettledYearIndex` persists; next year has a fresh once key; structure condition carries. |
| Observation | `digesterStatus` history and lots. |
| Exact symbols | `buildDigester`, `settleBiogasRevenue`, `applyDigestate`, `digesterNavDeltaCents`, `assertStateInvariants`. |

## Reconciliation (100-head herd, source constants)

| Line | Cents |
|---|---|
| Capital out | -2,000,000 |
| Structure asset 60% | +1,200,000 |
| Decommission payable | -200,000 |
| Holding NAV after build | **-1,000,000** |
| Annual flat cash | +1,000,000 |
| Digestate production cost | -2,000 |
| Digestate handling cost | -1,000 |
| Net annual cash | **+997,000** |
| Digestate inventory asset | +2,000 (consumed when applied) |
| Payback on net capital at risk (800,000) | ~0.8 yr of net cash |

The advertised `navDeltaCents` of 0 differs from the measured -1,000,000 by exactly the annual revenue it treats as an asset.

## What holds

- Every cash leg is once-keyed and ledger-balanced.
- The structure and payable are priced once, and retirement at book value is NAV-neutral.
- A second year is reachable: fresh once key, persisted history, bounded fields.
- Digestate converts a byproduct into a soil mutation rather than free nutrients.

## Gaps

- **Flat payment survives feedstock loss** (EN-BG-01): with 0 head the settlement still pays 1,000,000c and mints 1 kg of digestate; the head gate is never re-checked.
- **Advertised NAV delta is wrong** (EN-BG-02).
- **Cash report overstates by digestate costs** (EN-BG-04).
- **No deadline enforcement** (EN-BG-05).
- Economic viability is not established: the payback above assumes the contract keeps paying and ignores future decommission cash and the opportunity cost of capital.

## Finding links

EN-BG-01 (Medium), EN-BG-02 (Medium), EN-BG-04 (Low), EN-BG-05 (Low).
