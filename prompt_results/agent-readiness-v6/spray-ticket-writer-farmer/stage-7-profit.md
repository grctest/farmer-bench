# Stage 7: profit (spray-ticket writer, v6 re-run)

**Verdict:** Not verifiable from source. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Settled | `postLedgerEntry`, `accountBalanceCents` | `engine/ledger.ts` | ticket costs and rebook debits post once | source-verified |
| Settled | `scoreFarmRun`, `environmentalQualityBreakdown` | `engine/scoring.ts` | NAV counts drift/complaint effects once | source-verified |
| Durable | `assertStateInvariants`, `assertSprayerHygieneState` | `engine/state/invariants.ts`, `invariants-extra.ts` | survive tick/phase/year | source-verified |
| Counterfactual | `v6-spray-ticket-strict-mode-farmer` | `runner/lifecycle-drivers-environmental.ts:1639-1648` (`proxyLens`, 60_000 vs 0 via `traceabilityCreditCents`) | harness proxy, not a game gate | committed-artifact |

## Trace

Ticket-driven costs and crop effects reach harvest lots, residue/quality sale gates, `sell_spot`/`settle_elevator`, ledger balances and dual-basis NAV through the live paths in stages 2–6; `assertStateInvariants` and `assertSprayerHygieneState` guard retries and year boundaries. **Comparability:** the strict-ticket advantage is priced only by the `proxyLens` in the counterfactual harness, not by a public dispatcher gate, so a source-only audit cannot claim this persona is profitable. The published reference driver is unprofitable on seeds 1–3 (`README.md:3`; `docs/reference/scripted-year-baseline.json`) and is a whole-farm regression, not a ticket-discipline A/B (**committed-artifact**). Economic viability is therefore **not verifiable**; technical support is partial (T-01–T-04).

Finding links: [T-01](../findings-and-fixes.md#t-01--blank-and-vague-tickets-receive-the-same-booking-path-as-complete-tickets), [T-02](../findings-and-fixes.md#t-02--stop-breach-consequences-are-discovered-at-completion-rather-than-before-execution).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) T-01, T-02, T-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/registry-work-order-activation.ts`. Historical stage analysis above is retained; no runtime probe was run.
