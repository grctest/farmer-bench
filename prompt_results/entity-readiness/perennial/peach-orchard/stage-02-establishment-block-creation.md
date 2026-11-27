# Stage 2 — Establishment and block creation (`peach`)

**Verdict: Partially functional.** Priced block/structure post once; empty-field check incomplete.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Known field, no existing block | S | `perennial-blocks.ts#establishBlock:213–222` | pass |
| Valid system; cash ≥ `acres × 1,500,000 × costFactor` | S | `perennial-blocks.ts:216–226`, `#perennialBlockValueCents:174–187` | pass |
| `establishedYearIndex`, `establishedDay`, load 60, empty history | S | `perennial-blocks.ts:227–238` | pass |
| `PERENNIAL-<fieldId>` structure, condition 100, resale = value | S | `perennial-blocks.ts:252–259` | pass |
| Single `equipment`/`cash` posting; cash from ledger | S | `perennial-blocks.ts:239–271` | pass |
| Failed call rolls back | S | `perennial-blocks.ts:215–226`; handler `:95` | pass |
| Existing stand/easement/energy site rejected | S | only `perennialBlock` checked | fail P-05 |

## Trace

`establish_perennial_block` (order 147, `field_work`, M/A/E) → one registry entry, no prerequisite → handler `registry/perennial-blocks.ts:66–96` → `establishBlock` → immutable fields update, appended structure, one balanced `postLedgerEntry`, `accountBalanceCents` refresh → no scheduler/Night call → `get_perennial_status` → `computeNav` structures bucket (`scoring.ts:273`, `:282`, `:551`) → invariants `state/invariants.ts:1011`, `invariants-extra.ts:382–399`. `structuresWearNight` (`finance/household-night.ts:14–31`) later decays the structure (P-04). Rejections preserve state and are retryable.
