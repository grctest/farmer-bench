# Metered-export-outage-lien farmer - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** the export/lien skeleton is real - both export tool names share one settlement handler, caller price/kWh are echoed as ignored, the lien gate runs before settlement and names `release_lien`, settlement is once-keyed per meter credit sequence, and Night outage/fuel carry is in `power-system.ts`. Two gaps were confirmed: a generator is "usable" without the auto-transfer automation asset, and the export meter balance keeps accruing across outage days even though settlement is refused while the grid is down.
- **Economic result:** **not established**. Export revenue is meter-derived but no fixed-seed export/outage margin exists.

Context: `realism_v1`, opening `standard`, 365 days. No dispatcher probe authorized - **not re-probed**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Meter truth | [stage-1-meter-truth.md](stage-1-meter-truth.md) | Partially functional |
| 2 | Outage | [stage-2-outage.md](stage-2-outage.md) | Fully functional |
| 3 | Critical load | [stage-3-critical-load.md](stage-3-critical-load.md) | Partially functional |
| 4 | Lien gate | [stage-4-lien-gate.md](stage-4-lien-gate.md) | Fully functional |
| 5 | Release and basis | [stage-5-release-basis.md](stage-5-release-basis.md) | Partially functional |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
