# Neglect and omission clock — source-only audit

Theme: what happens when a required chore, delayed pass, skipped harvest, or missed milking is simply not done, and how neglect compounds across ticks, phases, and years with no silent resets.

Overall verdict: **Partially functional** — care, reserve, milking, maintenance, waste, and owner-load clocks advance on persisted counters with live Night readers; a single later action cannot erase most accumulated debt, but several clocks lack a published no-reset proof source-only.

Technical-support result: **Partially functional** — omission surfaces, aging counters, degradation ticks, and deadline observations are wired; a few deadline-but-no-mutation paths remain gaps.
Economic result: **Partially functional** — fines, repair bills, mortality, and yield penalties settle once via committed seams; cross-outlet refusal parity is incomplete.

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730-day multi-season assertions source-derived; `realism_v1` only where per-animal or zone detail matters). No runtime probe was authorized or executed.

Evidence classes used: **source-verified**, **committed-artifact**, **historical**. No `runtime-probed` claims are made.

| Gate | Verdict | File |
|---|---|---|
| 1. Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2. Immediate and stateful | Partially functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3. Progressive and bounded | Partially functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4. Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5. Persistent | Partially functional | [gate-05](gate-05-persistent.md) |
| 6. Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7. Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8. Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9. Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10. Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

Coverage caveats: source-only; no dispatcher execution and no seeds run. A deadline helper or notice without a live writer is recorded as a gap, never as an implemented clock.

Further: [causal-chain-matrix](causal-chain-matrix.md) · [findings-and-fixes](findings-and-fixes.md) · [verification](verification.md).
