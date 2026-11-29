# Food-safety residue lab — agentic readiness (re-run 3)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

This is a source-first re-audit of the single `food_safety_residue_lab` testing service against the current `src/` tree and `lat.md/`. Every claimed gap was re-derived from current source; findings that no longer reproduce are moved to the "Now-fixed / resolved" section of `findings-and-fixes.md`. No fixed-seed dispatcher probe was run and no runtime success is claimed.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Three registered tools (`run_residue_test`, `cancel_residue_test`, `clear_honey_residue`) resolve once and the positive-screen + fine path is live, but two Low gaps remain (engine helpers cited as tools; cancellation no-op). |
| Economic viability | Not verifiable | Fee (1,500¢) and fine (30,000¢) are rule-derived and post once; no fixed-seed season A/B was run, so profitability is not established. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| L-1 | Low | Open (stages 1, 4) | Prompt cites `residueTestRequired`/`residueTestOutcome` as exposed tools; they are engine helpers. |
| L-3 | Low | Open (stage 8) | `cancel_residue_test` cannot cancel a pending screen because tests are synchronous. |
| H-1 | High | Now-fixed | Positive screen, persisted result and once-per-lot fine are all live in `runResidueTest`. |

See `findings-and-fixes.md` for full evidence, exact fixes and regressions, and `verification.md` for the probe record and evidence legend.

## Stage index

1. `stage-1-identity-discovery.md` — identity, service id and discovery
2. `stage-2-effect-vs-record.md` — what it does vs what it records
3. `stage-3-best-time.md` — best time to engage (withdrawal windows)
4. `stage-4-worst-time.md` — worst time and failure consequences
5. `stage-5-booking-capacity.md` — booking, idempotency and capacity
6. `stage-6-pricing-reputation.md` — pricing and reputation
7. `stage-7-quality-gates.md` — service quality and sale gates
8. `stage-8-cancellation-failure.md` — cancellation and failure modes
9. `stage-9-interactions.md` — interaction with fields, herds, lots, sales
10. `stage-10-settlement-nav.md` — settlement, ledger and NAV
11. `stage-11-standing-reputation.md` — standing and reputation
12. `stage-12-profit-repeatability.md` — profit and repeatability
13. `stage-13-invariants-365d.md` — invariants, guards and 365-day durability
