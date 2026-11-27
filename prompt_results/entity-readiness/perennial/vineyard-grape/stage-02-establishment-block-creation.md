# Stage 2 — Establishment and block creation (`grape`)

**Verdict: Partially functional.** Priced block and NAV structure post once; the empty-field precondition is incomplete.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Known field, no existing block | S | `perennial-blocks.ts#establishBlock:213–222` | pass |
| Valid training system; cash ≥ `acres × 2,200,000 × costFactor` | S | `perennial-blocks.ts:216–226`, `#perennialBlockValueCents:174–187` | pass |
| `establishedYearIndex`, `establishedDay`, `cropLoadPct = 70`, empty history | S | `perennial-blocks.ts:227–238` | pass |
| `PERENNIAL-<fieldId>` structure, condition 100, resale = block value | S | `perennial-blocks.ts:252–259`, `#blockStructureId:169` (private) | pass |
| Single `equipment`/`cash` posting, cash from ledger | S | `perennial-blocks.ts:239–271` | pass |
| Failed establishment rolls back | S | early returns `:215–226`; handler returns original state `registry/perennial-blocks.ts:95` | pass |
| Existing crop stand / easement / energy site rejected | S | only `field.perennialBlock` checked | fail P-05 |

## Trace

`establish_perennial_block` (order 147, `field_work`, M/A/E; `fieldId|field_id`, `cropId|crop`, `trainingSystem|training_system`) → one registry entry with no prerequisite → handler validation at `registry/perennial-blocks.ts:66–96` → `establishBlock` → new immutable fields array, one appended structure, one balanced `postLedgerEntry` (`ledger.ts#postLedgerEntry`), `accountBalanceCents` cash refresh → no scheduler/Night caller → `get_perennial_status` observation → `computeNav` structures bucket (`scoring.ts:273`, `:282`, `:551`, `:667`) → invariants `state/invariants.ts:1011` and `invariants-extra.ts:382–399`. `structuresWearNight` (`finance/household-night.ts:14–31`) later decays the structure, contradicting the "undepreciated" claim (P-04). Rejections are specific and non-destructive; retry after funding succeeds.
