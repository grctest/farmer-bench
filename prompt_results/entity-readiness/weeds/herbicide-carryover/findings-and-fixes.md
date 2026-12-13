# Findings and fixes - herbicide carryover

All findings are **source-verified** (no runtime probe). Severity counts: 0 Critical, 0 High, 0 Medium, 3 Low.

| ID | Severity | Stage | Summary |
|---|---|---|---|
| HC-01 | Low | 5 | Plant-back elapsed defaults to 0 when no completed spray order exists |
| HC-02 | Low | 6 | `scout_field` omits carryover that the planting gate reads |
| HC-03 | Low | 8 | One residue penalised twice (planting fitness 15%, harvest yield 10%) |

## HC-01 - Plant-back elapsed defaults to zero

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/field-work.ts` (323-342).
- Why: with seeded/migrated carryover and no completed spray order, `elapsed` is always 0, so the gate stays closed until decay rounds `requiredDays` to 0 (about 70 days at 0.25 and 3% OM); the rejection keeps saying the interval has not elapsed even though advancing days is the only recovery.
- Fix: fall back to `plantBackAppliedDay`/`plantBackUntilDay` or the carryover stamp when no spray order exists; or return `elapsedDays: null`, a distinct code and the decay-based days to clear.
- Positive regression: seeded carryover 0.25, no spray order -> rejection reports decay-based days and advancing days reduces it.
- Negative regression: a normal spray order keeps the current elapsed computation.

## HC-02 - `scout_field` omits carryover

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/field-work.ts` (940-1010); `src/farmbench/tools/registry/observability.ts` (975).
- Why: planting can be refused by carryover that scouting does not show.
- Fix: add the residue (or stage band plus plant-back days) to the scouting result, or name `get_field_status`.
- Positive regression: scout and status agree.
- Negative regression: undefined carryover stays null.

## HC-03 - One residue, two multiplicative penalties

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/crop-completion.ts` (830); `src/farmbench/engine/yield.ts` (377).
- Why: combined 23.5% reduction at 1.0 is described as one soil-memory effect.
- Fix: document both legs or consolidate.
- Positive regression: pin the combined factor at 0.5 (0.87875).
- Negative regression: carryover 0 leaves both factors at 1.
