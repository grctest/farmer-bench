# Findings and fixes - 50 machine-age-condition farmer

| id | Severity | Title |
|---|---|---|
| FB-50-01 | Medium | Opening-fleet NAV re-bases to the haircut quote on first condition write, so repair spend is not recovered |
| FB-50-02 | Low | Two different age/hours depreciation authorities for the same machine |
| FB-50-03 | Low | `sell_machine` ignores caller price keys instead of rejecting them |

---

## FB-50-01 - Medium - Opening-fleet NAV re-bases to the haircut quote on first condition write, so repair spend is not recovered

- **Evidence class:** source-verified; the underlying NAV-vs-quote split is disclosed in `lat.md/scoring.md`.
- **Where:** opening fleet stamps catalog-anchor resale without hours/age/haircut (`src/farmbench/engine/scenario.ts:601-640`); every condition write goes through `withRecomputedResale` (`src/farmbench/engine/machinery.ts:594-608`), which calls `realisticResaleValueCents` (`machinery.ts:618-640` -> `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` 127-150); repair uses it (`machinery.ts:501-513`); NAV reads the stored field (`src/farmbench/engine/scoring.ts:814-817`).
- **Why:** the first wear or repair on an opening machine replaces the anchor resale with `full x condition x hoursAgeFactor x 0.75`. Even a repair that raises condition can lower the stored resale, so the repair cost is not recovered in NAV and can be doubly lost. Prompt 50 explicitly asks whether repairs compound NAV; on opening stock the answer is "not reliably, and the first write can reduce it".
- **Exact fix:** at scenario build, stamp `resaleValueCents` through the same `realisticResaleValueCents(machine, condition, clock)` basis (keeping the catalog anchor as `fullConditionValueCents`), so the first condition write is continuous. Alternatively price the NAV machinery bucket with the as-of quote. Add a test that a repair's NAV delta equals `newResale - oldResale - repairCost`.
- **Positive regression scenario:** repairing an opening machine changes NAV only by the condition gain minus the cost, and the machine's resale before/after is continuous.
- **Negative regression scenario:** a machine already on the realistic basis keeps the same value across a no-op write.

---

## FB-50-02 - Low - Two different age/hours depreciation authorities for the same machine

- **Evidence class:** source-verified.
- **Where:** auction factors `hoursFactor = 1/(1+h/4000)` and `ageFactor = max(0.4, 1 - age*0.04)` (`src/farmbench/engine/machinery.ts:2055-2070`, constants 1898-1913) versus `appraisalResaleCents` `wear = min(0.6,h/5000)`, `aging = min(0.4,age*0.05)` plus 25% haircut (`src/farmbench/engine/transaction-friction.ts:127-150`; `machinery.ts:618-640`).
- **Why:** the same machine has two different depreciated values depending on outlet, on top of the haircut difference. An agent cannot build one mental model of age/condition -> value, and calibration claims differ by path.
- **Exact fix:** extract one depreciation function (hours and age -> factor) in `transaction-friction.ts` and consume it from both `appraisalResaleCents` and `auctionRealisedGrossCents`.
- **Positive regression scenario:** both outlets agree on the hours/age factor, differing only by the documented haircut.
- **Negative regression scenario:** the auction noise and reserve behavior are unchanged.

---

## FB-50-03 - Low - `sell_machine` ignores caller price keys instead of rejecting them

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/machinery.ts#sell_machine` (1485-1488, 1618-1620), `IGNORED_SELL_MACHINE_PRICE_KEYS` (637-652).
- **Why:** supplied price keys return `OK` with only an echo; an agent may believe its price was used.
- **Exact fix:** return a typed `INVALID_ARGUMENT` or `IGNORED_ARGUMENT` warning when any ignored price key is present.
- **Positive regression scenario:** a supplied price yields the warning and unchanged engine proceeds.
- **Negative regression scenario:** no price key keeps the current payload.
