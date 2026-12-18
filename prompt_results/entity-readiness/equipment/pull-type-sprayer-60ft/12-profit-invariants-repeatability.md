# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Evidence class: **source-verified** for guard wiring; **historical** for changelog comparability notes. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all purchase/lease, spray, calibration, maintenance, repair and lay-up tools are registered |
| Reachable | PASS | availability predicates and opening-state prerequisites admit a sprayer path |
| Executed | PASS | handler → engine → scheduler/Night → observation → settlement → invariants traced across stages 1–11 |
| Effective | PASS | crop protection, chemical/cash state and asset value all consume persisted truth |
| Observable and recoverable | PASS | notices, alerts, deadlines and specific refusal codes with enabling tools |
| Settled and durable | PASS (static) | `postLedgerEntry` balanced postings, once-keys, snapshot hashing, `assertStateInvariants` at post-invoke and tick boundaries |
| Repeatable and economical | NOT VERIFIED | no fixed-seed 365-day run; no second-year replay; economic viability not established |

## Trace

- **Public tool / schema:** the full sprayer lifecycle tool set; `reflect`, `end_phase`, `end_day` for the phase clock.
- **Registration / availability:** `TOOL_REGISTRY`, `TOOL_BY_NAME` duplicate guard, `availableToolsForState`, `providerVisibleTools`, `exportToolSchemas`; dispatcher normalizes args (`normalizeToolArgKeys`) and validates closed schemas (`validateToolArgs`) before invoke.
- **Handler / engine:** engine mutations traced in stages 1–11. A reconciliation would run: purchase/lease (2.2M/1.155M/49.5k) → 7-day lead → 75 hp tractor bind → chemical reservation → calibrated spray at labelled rate (or 15% over + 7.5% overlap when overdue) → wear/service/repair → lay-up → resale/auction.
- **Scheduler/Night:** `engine/systems.ts` composes scheduler, agronomy, machinery and finance systems; `tick.ts#runTick` advances the four-phase clock.
- **Persistence/invariants:** `dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)` after each successful invoke (line 1620); `tick.ts#runTick` calls it at the tick boundary (line 117); `ledger.ts#postLedgerEntry` rejects unbalanced postings; canonical snapshot hashing is documented in `lat.md/state-model.md`.
- **Observation / settlement:** `buildObservation` per round; NAV machinery bucket = sum of `resaleValueCents`, receivables at par; forced/holding basis rules documented in `lat.md/finance.md`.
- **Economic reconciliation (source arithmetic only):** the used unit's minted NAV (≈478,500¢) is below the 1,155,000¢ cash paid; the opening fleet's 800,000¢ anchor is carried at 600,000¢. Overdue calibration adds a 15% over-application chemical waste and 7.5% overlap waste plus an efficacy haircut; RTK kit removes the overlap waste; service is the condition-gain repair quote floored at NAV uplift; lay-up is 8,500¢; auction nets 3% + 15,000¢ off a noisy condition/hours/age hammer. These variables are live, but their season net cannot be established without a run.

## Entity-specific checks

- Condition, calibration date, hygiene residue, cold-exposure counters and lay-up stamps are persisted seams that would carry into a second year; guard paths fail with specific codes.
- **Why not verifiable:** a source-only audit can prove every guard has a live caller and that arithmetic is internally consistent, but it cannot prove that a seeded 365-day dispatcher path reaches terminal state without harness faults, nor that a second-year replay holds invariants, nor that the sprayer is profitable. The optional fixed-seed probe was not authorized and was skipped; no runtime behavior was re-probed.

## Findings

- No new source defect. Economic viability is explicitly unestablished; technical support is contradicted only by SP16-BUFFER and SP16-RTK-HELPER (stages 4–5).

Back to the [pack index](README.md).
