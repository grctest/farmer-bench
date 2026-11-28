# Stage 12 — Profit, invariants and repeatability

**Gate bottom line:** NOT VERIFIABLE (technical support partly proven)

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — All tools above have single registrations and refreshed provider schemas (per root `CHANGELOG.md`, `committed-artifact`).
- **Reachable** — Phase, domain, cash, inventory and enabling-tool prerequisites were enumerated by source reads.
- **Executed** — Source arithmetic proves prices, capacities, stage weights and guard behavior; it does not prove a dispatcher path succeeds.
- **Effective** — State mutations were traced to persisted field/water/finance state.
- **Observable** — Rejection codes, notices and enabling tools were enumerated.
- **Settled** — Single-posting structure and `assertStateInvariants` wiring (`tick.ts#runTick`, `invariants-sensing-marketing-water.ts`) were confirmed by source.
- **Repeatable** — No authorized fixed-seed 365-day run exists, so terminal state, second-season persistence and the entity margin are unverifiable — WF-08.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Invariants wired at tick and year boundary | `tick.ts#runTick; state/invariants.ts; invariants-sensing-marketing-water.ts` | source-verified | PASS (structure) |
| Entity-level profit and repeatability | `no authorized dispatcher probe` | committed-artifact | NOT VERIFIABLE — WF-08 |

## Findings raised in this stage

- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
