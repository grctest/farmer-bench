# Gate 5 — Persistent (pumpkin)

Verdict: **Pass (source-derived; not re-probed).**

- The `cropStand` survives Day-365 rollover (clock-only rollover; no `cropStand` clearing) and blocks replanting unless failed (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- A prior unharvested pumpkin year persists as the named marker `unharvested_pumpkin` in bounded field history and imposes a 0.06 haircut per marker (floor 0.82) on a same/host-group successor (`UNHARVESTED_CARRYOVER_PENALTY_PER_MARKER`, `UNHARVESTED_CARRYOVER_FITNESS_FLOOR`, `src/farmbench/engine/field-history.ts:733-736,745`).
- Over-held lots keep their persisted storage quality and grade, and receivables/debts persist in `finance`/`ledger`.

Evidence: source-verified.
