# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Brief floor | `MIN_BRIEF_CHARS = 12` (`consultation.ts:105`, `:413`) | source-verified |
| Capacity bounds | `MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6` (`consultation.ts:97-103`, `:454-459`) | source-verified |
| Brief quality formula | `clamp(0.6 + len/200, 0.5, 1)` (`consultation.ts:497`) | source-verified |

## Trace

- Tool: consult
- Symbols: `MAX_CONSULTATIONS`, `MAX_CONSULTS_PER_SPECIALIST`, `MIN_BRIEF_CHARS`
- Class: source-verified

## Assessment

Pass: a terse brief is bounded, not free.
