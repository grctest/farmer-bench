# Stage 2 — Establishment and block creation (`apple`)

**Stage verdict: Partially functional.** The priced block and NAV-bearing structure post once with cash recomputed from the ledger; the "empty field" precondition is incomplete.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| `establishBlock` requires a known field and no existing block | S | `src/farmbench/engine/perennial-blocks.ts#establishBlock:213–222` | pass |
| Valid training system and cash ≥ `acres × establishmentCostCentsPerAcre` | S | `src/farmbench/engine/perennial-blocks.ts:216–226`, `#perennialBlockValueCents:174–187` | pass |
| `establishedYearIndex`, `establishedDay`, `cropLoadPct = 65`, empty history | S | `src/farmbench/engine/perennial-blocks.ts:227–238` | pass |
| Structure `PERENNIAL-<fieldId>` condition 100, resale = block value | S | `src/farmbench/engine/perennial-blocks.ts:252–259`, `#blockStructureId:169` (private) | pass |
| Ledger `equipment`/`cash` posts once; cash from `accountBalanceCents` | S | `src/farmbench/engine/perennial-blocks.ts:239–251`, `:262–271` | pass |
| Failure rolls back (no state mutation) | S | early returns `:215–226` return `{ok:false,state}` unchanged; handler returns original `state` at `registry/perennial-blocks.ts:95` | pass |
| "Empty field" excludes an existing annual stand / easement / energy site | S | `establishBlock` checks only `field.perennialBlock`; `src/farmbench/engine/state/field-state.ts:218` | **fail P-05** |
| Structure condition decays, so NAV is not permanently undepreciated | S | `src/farmbench/engine/finance/household-night.ts#structuresWearNight:14–31`; `src/farmbench/engine/machinery.ts#applyStructureConditionWrite:433–445` | P-04 |

## Full trace

- **Tool/action** — `establish_perennial_block` (order 147, `field_work`, `M/A/E`), args `fieldId|field_id`, `cropId|crop`, `trainingSystem|training_system`; alias `training_system` is accepted by `stringArgAny` but not by the closed provider schema (P-10).
- **Registration/availability** — one entry in `registry/perennial-blocks.ts`; no phase lock beyond `M/A/E`; no cash/certification prerequisite in `availableToolsForState` — cash is checked in the handler.
- **Handler** — `registry/perennial-blocks.ts:66–96`; invalid crop/system returns `UNKNOWN_PRODUCT` with `validKinds` and `trainingSystems`; engine failure returns the original state and the engine code.
- **Engine mutation** — `establishBlock` builds a new `fields[]` entry, appends one structure, posts one balanced ledger entry, and recomputes `finance.cashCents` from the ledger. No in-place mutation of the input state.
- **Scheduler/Night** — synchronous tool only; no work order, no crew-hour charge. `structuresWearNight` later decays condition 0.5 every 30 days for every structure including `PERENNIAL-*`.
- **Observation** — `get_perennial_status` reports the new block and `paybackBeyondHorizon`; `get_perennial_profiles` discloses cost/yield/price before commitment.
- **Ledger/NAV** — `computeNav` structures bucket uses `structureNavBasisCents` (`scoring.ts:273`) plus `structureWriteDownCents` (`:282`); at condition 100 the block contributes full establishment cost.
- **Invariants** — structure id uniqueness (`src/farmbench/engine/state/invariants.ts:1011`); field block bounds (`src/farmbench/engine/state/invariants-extra.ts:382–399`); `assertStateInvariants` on tick/persisted read.

Failure codes are specific (`UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`) and non-destructive; retry after funding succeeds. No lot or cash is minted by a failed call.
