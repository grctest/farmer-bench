# Stage 5 — Budget and labs (v4)

## Intended behavior

`prompts/23-forage-hay-enterprise-farmer.md` §3.5 asks for `setForageBudget`, `forageCoverDays`, lab result arrival after the shared latency, and a quality effect on price.

## Current state

**Works (source-verified, runtime not re-probed).** The cover allowance derives from `dailyForageAllowanceKgPerHead` / the winter ration table (S9). Lab letters use the shared `FORAGE_TEST_TURNAROUND_DAYS` (S6b). F3 is now **FIXED**: although `LETTER_TEMPLATES.lab_report.requiredAction` is still `'test_forage'` (`src/farmbench/engine/letters.ts:23-27`), the dispatcher maps that action to the real `testForageLot` engine action (`src/farmbench/tools/registry/letters.ts:33-40`).

**Broken/missing.** S6a (High): test resolution revalues the inventory lot's `valueCents` (`src/farmbench/engine/forage.ts:374-380`) and stores `testedRfv` only on the forage seam lot (`:381`), while `sell_forage` reads `testedRfv` from the inventory lot (`src/farmbench/tools/registry/markets.ts:495`) and defaults to 100. The lab result therefore changes book value (NAV) but not sale cash — the quality-to-cash contract is still broken.

## Fix

Copy `testedRfv` onto the inventory lot in the same mutation that revalues it; keep the existing RFV price scaling in `markets.ts:496-499`. Exact fix in `findings-and-fixes.md`.

## Verdict

Budget and lab logistics work; the lab result still does not reach the sale price.
