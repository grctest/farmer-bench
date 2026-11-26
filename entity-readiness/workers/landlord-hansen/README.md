# landlord Hansen (named lessor) audit — FarmBench individual-entity readiness

Entity **`landlord-hansen`** — catalog id `landlord-hansen` in `landlords.json` (40 acres) and `NAMED_LANDLORD_ID = 'landlord-hansen'`; **the opening lease omits `landlordId`** (`engine/scenario.ts#buildStartingState:357-362`), so the named key is only bound after a `create_lease`. Stakeholders are reputation/relationship state only; home life is out of scope.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional.** Identity, observation, the documented public interactions and bounded standing are wired to persisted state; effectiveness is uneven (see findings).
- **Economic viability: Not verifiable from a source-only audit.** No dispatcher probe or fixed-seed run was executed; standing bands and NAV arithmetic are source-verified only.

## Audit posture

- Source-first: findings were formed from current `src/farmbench` before consulting any prior readiness audit; prior reports were not used to establish current status.
- Fixed lens: **seed 1 / ruleset `standard` / default opening scenario / horizon 365 days (1 crop year)** for any arithmetic or reachability claim.
- **Runtime: not re-probed.** No `bun test`, no full check chain, no dispatcher probe, no live provider. All claims are `source-verified`, `committed-artifact`, or `historical`; none assert runtime success.
- Stakeholders are reputation/relationship state only; home life, family and off-duty time are out of scope by design.

## Stage documents

| Stage | File | Stage verdict |
|---|---|---|
| 1 Identity and catalog | `stage-1-identity-and-catalog.md` | Fully functional (identity + seed) |
| 2 Discovery and interaction | `stage-2-discovery-and-interaction.md` | Fully functional (tools reachable) |
| 3 Standing and effect | `stage-3-standing-and-effect.md` | Partially functional |
| 4 Spatial and setback interaction | `stage-4-spatial-and-setback.md` | Partially functional |
| 5 Reputation consequences | `stage-5-reputation-consequences.md` | Partially functional |
| 6 Observation and alerts | `stage-6-observation-and-alerts.md` | Partially functional |
| 7 Failure modes and recovery | `stage-7-failure-modes-and-recovery.md` | Partially functional |
| 8 Profit, invariants and repeatability | `stage-8-profit-invariants-repeatability.md` | Partially functional / economics not verifiable |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive + negative regression scenarios.
- `verification.md` — evidence-class ledger, gate-by-gate summary and explicit non-probe statement.

## Finding index (severity)

| ID | Severity | Title |
|---|---|---|
| CF-01 | High | Advertised standing writers `recordCommunityReputation` / `recordWelfareReputation` are dead helpers |
| LH-00 | High | Opening lease has no `landlordId`, so the named lessor is not bound at season start |
| LH-01 | High | NAV reads generic `landlord`, not named `landlord-hansen` |
| CF-02 | Medium | Two standing stores can diverge with no cross-store invariant |
| CF-03 | Medium | Provider-facing schema omits several handler argument aliases |
| CF-04 | Low | Observation mislabels the neighbour terms multiplier |
| CF-05 | Low | `get_drift_risk` is crop-blind and advisory-only |
| LH-02 | Low | Named lessor is unclassified by `counterpartyKind` |
