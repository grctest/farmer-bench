# Findings and fixes - machine age and condition

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Medium

### F50-1 - NAV condition writes use the hours age proxy while sale quotes use calendar age
- `src/farmbench/engine/machinery.ts#withRecomputedResale` (`:539-552`) calls `realisticResaleValueCents(machine, bounded)` with no `asOf`, so `machineAgeYears(engineHours)` (hours/1000) sets the age factor.
- Callers without `asOf`: `#applyMachineWear` (`:281`), `#repairMachine` (`:450`), the shop completion path.
- Callers with `asOf`: `#machineSaleQuoteCents` (`:1889-1894`), `src/farmbench/engine/observe-views.ts:1883`, machinery status `:1606`.
- Effect: for an old, low-hour machine, NAV (hours age) exceeds the sale quote (calendar age); a repair can raise NAV more than it raises realizable cash. Documented but unrepaired in `lat.md/scoring.md`.
- Fix: pass `state.clock` (or an `asOf`) through every condition write; `withRecomputedResale(machine, condition, clock)`.

## Low

### F50-2 - Opening-fleet resale invariant is one-sided
- `src/farmbench/engine/scenario.ts:625-640` throws only when `resaleValueCents > row.resale_value_cents`; zero or negative resale passes.
- Fix: assert the persisted resale equals `realisticResaleValueCents(machine, machine.condition, clock)` (and is > 0).

### F50-3 - Stale doc statement about the opening resale basis
- `lat.md/scoring.md` says the opening fleet's recorded resale is "un-haircut"; source `scenario.ts:598-618` persists it through `withRecomputedResale`, i.e. condition-scaled × hours/age × 0.75 haircut.
- Fix: correct the doc or, if un-haircut is intended, remove the appraisal from the opening write - but that would move every opening hash.

## Passing checks (no finding)

- `machineAgeYears` has live valuation callers, not display-only (`machinery.ts:569`, `:1971`; via `machineAgeYearsAt`).
- `AUCTION_AGE_DEPRECIATION_PER_YEAR` reduces settled auction gross (`machinery.ts:1971-1975`).
- `fullConditionValueCents` is a stable stamped basis (hours-independent) used by sale, repair and auction quotes.
- `USED_MACHINE_CONDITION` is applied on used purchase/replay paths (`machinery.ts` tool `:947`, `:1177-1201`).
- `collectRawSums` machinery bucket uses condition-scaled `resaleValueCents`, not purchase cost (`scoring.ts:780-783`).
- Repairs post real cash and recompute resale atomically (`machinery-repair.ts:320-370`).
