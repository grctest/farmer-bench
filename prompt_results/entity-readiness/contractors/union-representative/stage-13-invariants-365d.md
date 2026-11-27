# Stage 13 — Invariants, guard paths and 365-day durability

**Stage verdict: Partially functional.** The fee post, Night reply and tick all
hold the consultation and ledger invariants, and too-early/too-late/
insufficient-cash/duplicate guards fail safely. No source-level 365-day run was
executed, so terminal-state durability is source-reasoned only, not runtime
proven.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `assertStateInvariants` calls `assertConsultationState` in fixed order | `src/farmbench/engine/state/invariants.ts:89-144` (call at :133) | source-verified |
| Consultation validator checks cap, id uniqueness, enums, day ranges, confidence/suggestion bounds, per-specialist cap | `src/farmbench/engine/state/invariants-extra.ts:1006-1044` | source-verified |
| `runTick` checks invariants after all systems each tick | `src/farmbench/engine/tick.ts:99-104` | source-verified |
| Night reply is idempotent (already-resolved records skipped; one notice per id) | `src/farmbench/engine/consultation.ts:291-297,325-344` | source-verified |
| Year-boundary date math uses safe integers and 365-day wrap | `src/farmbench/engine/info-state.ts:185-205` | source-verified |
| Rejected requests leave state unchanged; no phantom debit | `consultation.ts:190-226` | source-verified |
| Tick/persistence commit uses canonical hashes and validated reads | `lat.md/simulation.md:25-29`; `lat.md/persistence-formats.md:19-23` | committed-artifact |
| Fixed-seed 365-day terminal state was not executed in this audit | `verification.md` | source-verified (this audit) |

## Full trace

- **Public tool/action + exact schema.** `manage_consultation{action:'request'|
  'status'}` and `manage_mail{action:'receive'|'list'|'open'|'flag'|'route'}`;
  schemas as stages 1/5.
- **Registration / availability predicate.** Phase `M/A/E`; Night mutations
  blocked at the dispatcher (`dispatcher.ts:1014-1035`), so a tick cannot be
  forced through a tool during Night.
- **Handler.** `registry/consultation.ts:27-87`; `registry/letters.ts:69-171`.
- **Engine mutation.** Fee posts once (`consultation.ts:246-262`); reply writes
  bounded fields only (`:319-323`); no mutation occurs on rejection
  (`:190-226`). Year-boundary crossings keep arrival days in 1..365 via
  `addInfoDays` (`info-state.ts:196-205`).
- **Scheduler / Night caller.** `runTick` advances the phase, runs the canonical
  system set including `createFinanceSystem` (which calls
  `advanceConsultationNight` at `finance-system.ts:139`), then asserts
  invariants (`tick.ts:99-104`). This repeats every tick of the 365-day run.
- **Persisted state + invariants.** The hub
  (`invariants.ts:89-144`) checks ledger/cash consistency (`:96`, `:123`) and
  the consultation seam (`:133`); the detail validator
  (`invariants-extra.ts:1006-1044`) enforces ≤24 records, unique ids, closed
  specialist/topic/suggestion vocabularies, 1..365 day ranges, confidence in
  0..1 and ≤6 per specialist. Snapshots re-validate state on read
  (`lat.md/persistence-formats.md:19-23`, committed-artifact).
- **Observation / alert.** `CONSULT_REPLY_READY` notices use the unique
  `NOTICE-CONSULT-<id>` key (`consultation.ts:336`), avoiding the duplicate-notice
  invariant class; `consultationAlerts` feeds each round
  (`observe-views.ts:2147`).
- **Ledger / NAV settlement.** Balanced posting at request; no Night ledger
  effect; NAV via cash (`scoring.ts:508,865-886`). No money mint on any guard
  path (early returns precede posting).
- **Exact source symbols.** `assertStateInvariants` (`invariants.ts:89`),
  `assertConsultationState` (`invariants-extra.ts:1006`), `runTick` (`tick.ts:80`),
  `createFinanceSystem` (`finance-system.ts:86`), `advanceConsultationNight`
  (`consultation.ts:282`), `addInfoDays` (`info-state.ts:196`).

## Findings referenced

- **M-2** — letter route can mark a failed debit as dispatched; the state stays
  invariant-valid but agent-visible recovery information is wrong.
- **M-3** — duplicate requests remain invariant-valid (unique ids, caps) while
  double-billing; the invariant layer cannot detect economic duplication.
- **Economic/runtime limit** — no fixed-seed 365-day terminal run was executed;
  durability beyond the source-level invariant chain is **not re-probed**.
