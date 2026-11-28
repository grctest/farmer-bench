# Stage 08 — Profit, invariants and repeatability

**Gate bottom line:** NOT VERIFIABLE (technical support partly proven)

resistance is derived from persisted work orders, seeds each season and gates the next spray — the 'advisory-only' premise is stale.

## Trace

- **Exposed** — Tool registrations and provider schemas were confirmed by source reads and the dated `CHANGELOG.md` (`committed-artifact`).
- **Reachable** — Phase/domain and enabling prerequisites were enumerated.
- **Executed** — Source arithmetic proves the priced ladder, yield multipliers and resistance penalties.
- **Effective** — Mutation of persisted field state was traced through Night agronomy and settlement.
- **Observable** — Alerts and status reads were enumerated.
- **Settled** — `assertStateInvariants` is invoked from `tick.ts#runTick` and validates carryover/resistance bounds (`invariants.ts:500-502`).
- **Repeatable** — No authorized fixed-seed 365-day run, so the per-entity margin and second-season persistence are unverifiable — WF-D-05.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Invariants wired at tick | `tick.ts#runTick; state/invariants.ts:500-502` | source-verified | PASS (structure) |
| Entity-level profit and repeatability | `no authorized dispatcher probe` | committed-artifact | NOT VERIFIABLE — WF-D-05 |

## Findings raised in this stage

- **WF-D-05 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
