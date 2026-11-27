# landlord Hansen (named lessor) — agentic readiness (source-first audit)

**Overall verdict: Partially functional.**

## Recorded context

- Seed: `b051-source-audit (fixed; no dispatcher probe authorized)`
- Ruleset: shipped catalog (neighbours/landlords/competitors/markets/negotiation profiles)
- Opening scenario: Opening leased 40-acre parcel with `landlordId=landlord-hansen`; agent inspects lease standing, notices and negotiation.
- Horizon: 365-day crop year, 4 phases/day; second-year paths source-only
- Runtime: **not re-probed** (no dispatcher run, no `bun test`, no live model). All claims are **source-verified** against current files; committed artifacts are historical dated evidence only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and catalog | `stage-1-identity-and-catalog.md` | Fully functional |
| 2 Discovery and interaction | `stage-2-discovery-and-interaction.md` | Partially functional |
| 3 Standing and effect | `stage-3-standing-and-effect.md` | Mostly functional |
| 4 Spatial and setback interaction | `stage-4-spatial-and-setback.md` | Partially functional |
| 5 Reputation consequences | `stage-5-reputation-consequences.md` | Fully functional |
| 6 Observation and alerts | `stage-6-observation-and-alerts.md` | Mostly functional |
| 7 Failure modes and recovery | `stage-7-failure-modes-and-recovery.md` | Partially functional |
| 8 Profit, invariants and repeatability | `stage-8-profit-invariants-repeatability.md` | Not verifiable (source-only) |

## Top findings

- **### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds**
- **### NB-02 (Low) — Drift exposure for sensitive/water/town neighbours is unconditional**
- **### NB-03 (Low) — NAV prices neighbour standing but donations are neutralised without disclosure**
- **### LH-01 (High) — Landlord-hansen standing drives leases/NAV but not negotiation opening**
- **### LH-02 (Medium) — Clawback for the named lease is cash-capped and coarsely triggered**

See `findings-and-fixes.md` for fixes/regressions and `verification.md` for evidence classes.
