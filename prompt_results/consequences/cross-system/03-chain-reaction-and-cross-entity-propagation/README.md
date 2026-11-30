# Chain reaction and cross-entity propagation — source-only audit

Theme: how one local failure travels through shared people, equipment, water, soil, air, neighbours, storage, and finance into a snowballing farm-wide loss, following persisted carriers and published authorities.

Overall verdict: **Partially functional** — disease, wet-grain, machinery, water, drift, and finance carriers exist with live readers at the next hop; several multi-hop cascades rely on advisory views or single-path wiring rather than end-to-end persisted chains.

Technical-support result: **Partially functional** — origin stamps, carrier fields, and per-hop readers are wired for the main paths; a few hops (burst pipe, feed diversion, collateral) lack a traced live reader.
Economic result: **Partially functional** — losses settle once via committed seams; every-outlet refusal parity for propagated truth is incomplete.

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730-day cascade assertions source-derived; `realism_v1` only for per-pen, zone, or grid spread). No runtime probe was authorized or executed.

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

Coverage caveats: source-only; no dispatcher execution and no seeds run. A co-occurring failure without a reader of the source field at the target is not counted as propagation.

Further: [causal-chain-matrix](causal-chain-matrix.md) · [findings-and-fixes](findings-and-fixes.md) · [verification](verification.md).
