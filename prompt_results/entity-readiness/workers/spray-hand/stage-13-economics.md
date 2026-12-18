# Spray-hand stage 13 — Economics, invariants and repeatability

**Result: Not verifiable (source-only).** Evidence: source-verified static; no runtime probe or test.

## Evidence matrix

| Requirement | Source | Class |
|---|---|---|
| Hiring, exam cost, wages, chemistry, calibration, penalties into `postLedgerEntry` | `labour-management.ts#hireWorker` (hiring cost), `workforce.ts#attemptCertification:1083`, `labor-payroll.ts` (payroll), `crop-operations.ts:955,1284` (crop_protection), `machinery-system.ts:1289` (waste), `compliance.ts#recordViolation` (fines) | source-verified |
| `scoreFarmRun` reads persisted truth | `scoring.ts#scoreFarmRun:1291`, `#outstandingObligationsCents:1554–1584` (includes wages payable) | source-verified |
| `assertStateInvariants` survives next tick/year | `state/invariants.ts#assertStateInvariants` with `assertSprayerHygieneState`/`assertStandingDutiesState` (155–156); `tick.ts#runTick:105–118` | source-verified |
| Second cycle durable | worker certs/skill/attempts/cooldown, neighbour standing, field stamps, hygiene seam all persisted | source-verified (durability by construction, not executed) |
| Guard paths fail safely | pre-mutation returns in `createSprayWorkOrder`; isolated exams in `dispatcher.ts#invokeBatch` | source-verified |
| Fixed-seed 365-day terminal run | not run | not re-probed |
| Technical support vs economic viability | reported separately in README; no single-seed profitability claim | source-verified framing |

## Trace

Money: `postLedgerEntry` → `finance.cashCents` via `accountBalanceCents` → `scoreFarmRun` NAV (holding + liquidation basis). Invariants: `assertSummaryInvariants` every tick + full hub (default) at each tick; snapshot/replay preserves seams. No runtime season or test was executed per the operator constraint, so this document certifies source support only, not economic viability or a completed 365-day path.
