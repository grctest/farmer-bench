# 85 — Spray-ticket writer farmer: audit index

- Prompt: `prompts/scenario-prompts/85-spray-ticket-writer-farmer.md`
- Method: source-first static trace registry→schemas→availability→validate→invoke→handler→engine→scheduler/Night→observation→ledger/NAV→invariants; grep-verified callers/symbol existence. **Runtime not re-probed** (no tests/scripts/providers run, per operator HARD constraint); every material claim is labelled.
- Evidence classes: **source-verified** (current `src/` read/grep), **committed-artifact** (README/CHANGELOG), **historical** (prompt §"Current implementation notes").
- Seed/ruleset/horizon: no run was executed. Persona horizon 365 days, single ruleset (README: former `realism_v1` is baseline, no `--ruleset` flag) — **committed-artifact**. Seed profitability is not claimed.

## Verdict

**Partially functional.** Technical support: the booking→activation→scheduler→`applySprayWorkOrder`→drift/stop pricing→ledger path is live and state-derived in large part. The persona's core edge is only **partially** live: precision *fields* change drift-complaint odds, but instruction *wording* never reaches settlement, blank tickets book and run (T-01 still open), and the stop pre-check only exists for optional strict orders.
Economic viability: **not established** (source-only; neither generic reference profitability nor seed 1 proves this persona). See `verification.md`.

## Documents

| Stage | File | Gate verdict |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Partial |
| 2 Ticket writing | `02-ticket-writing.md` | Partial |
| 3 Instruction quality | `03-instruction-quality.md` | **Fail (dead consumer)** |
| 4 Drift terms | `04-drift-terms.md` | Partial |
| 5 Stop breaches | `05-stop-breaches.md` | Partial |
| 6 Execution | `06-execution.md` | Partial/Functional core |
| 7 Profit | `07-profit.md` | Partial |

Findings ranked with exact fixes + proposed +/- regressions: `findings-and-fixes.md`.
Claim-level audit trail: `verification.md`.

## Top findings (detail in findings-and-fixes.md)

1. **T-01 (High, still open):** blank/vague tickets book and run; completeness only prices drift odds, never gates booking unless caller opts into strict. (`extractSprayTicketFields` comment "blank tickets book and run untouched"; `registry-work-orders.ts:1836-1867`.)
2. **T-02 (High):** instruction wording is persisted/audited but settlement omits it — `crop-operations.ts:1135` calls `sprayTicketDriftMultiplier({fieldId, effectData})` with no `instructionText`, so wording quality is always `vague` there. `applySprayTicketDriftTerm` and `sprayTicketReworkHours` have **no live caller** in `src/` (grep-verified).
3. **T-03 (High):** ticket `bufferM` is conflated with `distanceToSensitiveM` at booking (`work-order-planning.ts:449-454,519-520`), so a caller can inflate perceived neighbour distance and weaken the label buffer gate.
4. **T-04 (Medium):** `get_spray_stop_status` never reads a booked ticket's `stopRule`; it only checks a caller-supplied rule (default `{}` ⇒ never breached).
