# 13 — Invariants, guard paths and 365-day durability

**Stage result: Partially functional (source-only; no runtime probe)** (source-verified).

The lawyer loop has complete invariant coverage at the state boundary, deterministic guard paths and no cross-year state hazard in source. Runtime durability (a fixed-seed 365-day run reaching terminal state without harness faults or money minting) was **not** executed, so the runtime half of this stage is explicitly unverified.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Consultation invariant registered | `{ domain: 'consultation', check: assertConsultationState }` in the invariant registry | source-verified | `src/farmbench/engine/state/invariants.ts:203` |
| Cap/ID checks | `MAX_CONSULTATIONS`, unique ids, per-year-per-specialist `MAX_CONSULTS_PER_SPECIALIST` | source-verified | `src/farmbench/engine/state/invariants-extra.ts:1786`–`:1880` |
| Fee integrity | for non-standing-priced specialists (lawyer) `request.costCents === SPECIALISTS[id].costCents`; conflict flag equals the catalog flag | source-verified | `src/farmbench/engine/state/invariants-extra.ts:1805` |
| Record field bounds | `briefQuality` 0.5–1, brief length ≥12, valid topic, valid suggestion/verdict vocabulary, valid expiry, valid second-opinion shape | source-verified | `src/farmbench/engine/state/invariants-extra.ts:1811`–`:1875` |
| Invariants run every tick | `runTick` runs `assertSummaryInvariants` then `assertStateInvariants` (default `validate: true`) | source-verified | `src/farmbench/engine/tick.ts:109`, `:122` |
| Guard: unknown specialist | `UNKNOWN_SPECIALIST`, state unchanged | source-verified | `src/farmbench/engine/consultation.ts:383` |
| Guard: wrong topic | `VALIDATION_ERROR`, state unchanged | source-verified | `src/farmbench/engine/consultation.ts:391`, `:394` |
| Guard: insufficient cash | `INSUFFICIENT_FUNDS` → `INSUFFICIENT_CASH`, no ledger change | source-verified | `src/farmbench/engine/consultation.ts:506` |
| Guard: duplicate | `DUPLICATE_CONSULT`, no ledger change | source-verified | `src/farmbench/engine/consultation.ts:445`, `:455` |
| Guard: cap | `RECORD_CAP_EXCEEDED`, no ledger change | source-verified | `src/farmbench/engine/consultation.ts:480`, `:486` |
| Guard: cross-year arrival | `VALIDATION_ERROR`, no ledger change | source-verified | `src/farmbench/engine/consultation.ts:513` |
| No fee-without-advice | arrivals are always in-year and resolve at Night; failed bookings never post | source-verified | `src/farmbench/engine/consultation.ts:509`, `:559`, `:629` |
| Year-boundary persistence | records carry `requestedYearIndex`; caps are year-scoped; no year rollover deletes the array | source-verified | `src/farmbench/engine/consultation.ts:477`, `:543`; `src/farmbench/engine/state/invariants-extra.ts:1786` |
| 365-day terminal state | **not executed** — no fixed-seed dispatcher probe; no claim of runtime success | not probed | — |
| Money minting path | none found: fee and refund legs are exact inverses, forfeiture has no cash leg, no other ledger writer for consultations | source-verified | `src/farmbench/engine/consultation.ts:559`, `:1710` |

## Complete trace

- **Exposed/Reachable/Executed:** request → ledger + record; Night resolution; gate read.
- **Scheduler/Night caller:** `advanceConsultationNight` is invoked on the Night finance system (`finance-system.ts:182`); `runTick` validates after the tick.
- **Persisted state and invariants:** every accepted consultation is validated by `assertConsultationState` at the next tick boundary. `assertLedgerBalanced` (ledger invariant) covers the fee posting.
- **Guards:** all guard paths return the incoming state object unchanged; no partial record or partial posting.
- **Durability across the year boundary:** `expiresYearIndex`/`expiresDay` can spill into the next year by design (`addInfoDays`); the absolute comparison in `consultationIsFresh` handles it. The `requestedYearIndex` cap check prevents cross-year budget leakage.
- **Unverified:** a 365-day fixed-seed run reaching terminal settlement with the lawyer engaged. That remains an operator step (see the recorded scenario in the README).

## Verdict

Source-level invariants, guards and durability look sound; runtime durability is unproven. **Partially functional (source-verified only).**
