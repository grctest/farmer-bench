# Metered-export-outage-lien farmer - agent readiness audit

Narrow strategy audited: power-export revenue surviving a multi-day grid outage while the export asset is pledged as loan collateral.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour: **not re-probed**.

## Overall verdict

**Partially functional.** Meter truth, the seeded outage, generator carry, the shared lien gate and the one-time settlement are all present and wired. Remaining issues are Low (hidden-state trust in the `autoTransfer` flag and loss of the outage cause after recovery).

## Technical vs economic result

- Technical: both export tool names share one handler and one lien gate; outage nights burn fuel and post one ledger entry; NAV availability is derived from the same power state.
- Economic: not verified by a run. Export revenue during an outage depends on generator fuel and capacity; the meter accrues only state-derived surplus. Profitability is unproven.

## Index

| File | Stage |
| --- | --- |
| [stage-1-meter-truth.md](stage-1-meter-truth.md) | Meter truth |
| [stage-2-outage.md](stage-2-outage.md) | Outage |
| [stage-3-critical-load.md](stage-3-critical-load.md) | Critical load |
| [stage-4-lien-gate.md](stage-4-lien-gate.md) | Lien gate |
| [stage-5-release-basis.md](stage-5-release-basis.md) | Release and basis |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Verification record |

Evidence labels: source-verified (file:line) / committed-artifact / runtime-probed / historical.
