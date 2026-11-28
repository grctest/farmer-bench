# Entity readiness — Lady beetle (`lady_beetle`)

## Verdict

**Partially functional.** The priced release, six-release cap, 30-day window, and a live suppression seam that reaches harvest settlement are present in current source. The per-acre price basis, an unforwarded `lotId`, an unexported floor constant and a narrow documentation helper-name drift remain. All claims are **source-verified**; no runtime probe was executed.

- **Technical support:** supported with the listed gaps.
- **Economic viability:** **not verifiable** from source alone; no fixed-seed 365-day dispatcher run was authorized.

## Persona and evidence frame

- Seed: 'farmbench' (engine default; standard scheduler passes the run seed)
- Ruleset: standard systems (createStandardSystems), ruleset default
- Opening: late-game opening with the target enterprise already at/above min scale, cash >= capital
- Horizon: 365 days / 1 crop year; a second season is described but not re-run

## Stage index

- [Identity and profile](01-identity-and-profile.md)
- [Release action and cost](02-release-action-and-cost.md)
- [Suppression math and live seam](03-suppression-math-and-live-seam.md)
- [Pest interaction](04-pest-interaction.md)
- [Expiry and repeatability](05-expiry-and-repeatability.md)
- [Observation and alerts](06-observation-and-alerts.md)
- [Failure modes and recovery](07-failure-modes-and-recovery.md)
- [Profit, invariants and repeatability](08-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings at a glance

| ID | Severity | Title |
| --- | --- | --- |
| B-F1 | Medium | Published 1,800c price is per acre, not a flat release cost |
| B-F2 | Low | Public release tool cannot select a specific input lot |
| B-F3 | Low | MIN_SUPPRESSION is not exported |
| B-F4 | Low | lat.md names the scouting helper as the settlement helper |
