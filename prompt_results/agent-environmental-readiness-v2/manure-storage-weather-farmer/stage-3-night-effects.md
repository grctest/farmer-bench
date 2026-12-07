# Stage 3 - Night effects

Question: does the Night pass charge overflow and cure compost with booked turn labour?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Night pass is live | Yes, called from the finance system | `src/farmbench/engine/finance-system.ts:198` | source-verified |
| Overflow detected | Yes, when generation exceeds headroom | `src/farmbench/engine/manure-storage.ts:572-589` | source-verified |
| Overflow posts a real fine | Yes, `fines` debit + cash credit | `src/farmbench/engine/manure-storage.ts:590-598` | source-verified |
| Fine is once per episode | Yes, `marks` set; cleared at <= 90% capacity | `src/farmbench/engine/manure-storage.ts:571,589-622` | source-verified |
| Fine respects cash | No: posts even into negative cash | `src/farmbench/engine/manure-storage.ts:592-598` via `pay` (`:251-297`) | source-verified |
| Compost temperature advanced | Yes, seeded |
| Compost cure transition | Yes, 3 turns + 60 days | `src/farmbench/engine/manure-storage.ts:625-676` | source-verified |
| Cure labour charged | Yes, at cure only | `src/farmbench/engine/manure-storage.ts:652-667` | source-verified |
| Turn labour charged at turn | No: only accumulated in `labourHours`, `costCents: 0` | `src/farmbench/engine/manure-storage.ts:946-972` | source-verified |
| Cure charge idempotent | Yes, `curedOnYearIndex` guard | `src/farmbench/engine/manure-storage.ts:656-667` | source-verified |

## Per-stage trace

- **Tool / schema:** overflow and cure are automatic; turning is `manage_manure action=turn`.
- **Registration / availability:** finance system is in the standard set (`src/farmbench/engine/systems.ts` finance entry).
- **Handler:** `advanceManureStorageNight` (`manure-storage.ts:558-700`).
- **Engine mutation:** facility `levelKg`, overflow marks, windrow `temperatureC`/`cured`/`labourHours`, herd pool.
- **Scheduler / Night caller:** `finance-system.ts:198`.
- **Persisted state / invariants:** `manureOverflowMarks` (`manure-storage.ts:56`), windrow fields (`:126-147`).
- **Observation / alert:** `MANURE_OVERFLOW` notice (`:599-615`), near-capacity alert (`:1143-1168`).
- **Ledger / NAV:** overflow fine (`:592-598`), cure labour (`:659-665`).
- **Source symbol:** `advanceManureStorageNight` (`manure-storage.ts:558`), `turnCompost` (`:927`).
- **Evidence class:** source-verified.

## What works

Overflow is a real economic event with a notice, and compost temperature/cure is simulated over time with a seeded heat roll. Cure charges the accumulated labour exactly once.

## What is broken or missing

1. **Turn labour is not settled when performed.** `turnCompost` adds 1.5 h to `labourHours` and returns `costCents: 0`; the money is only posted when the windrow cures, and if it is never cured (or the run ends first) the labour is never paid. The doc's "turnCompost books turn labour" is therefore an accumulator, not a posting.
2. **Overflow fines can push cash negative** with no affordability branch, unlike most other engine charges. That may be intentional for a regulatory fine but should be explicit.

## Fixes

- Post the turn labour cost in the turn handler (or at least in the same Night pass), and keep only `COMPOST_CURE_LABOUR_HOURS` for the cure step.
- Decide and document whether fines are unavoidable (allow negative cash) or deferred to accounts payable; if unavoidable, add a notice explaining the overdraft.
