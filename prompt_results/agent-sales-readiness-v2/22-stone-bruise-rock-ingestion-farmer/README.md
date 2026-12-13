# 22 - Stone-bruise / rock-ingestion farmer

Lens: stone load docks root-crop value and rock without a trap bills repair and downtime.

**Verdict: works with gaps.** The stone-to-money chain is real and wired at harvest settlement, but the rock-trap mitigation has no enabling tool, and the observation under-reports the combined stone haircut.

## Method

Source-only audit of `/workspace/farmer-bench` at the current tree. Design docs read: `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`, plus the root `README.md`. No runtime probe was executed (batch rules: source-only; no dispatcher probes, no full test suite). Every claim below is a file/symbol trace with the live-caller chain; runtime behaviour is marked "not re-probed".

## Documents

| # | Stage | Document |
|---|-------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Stone scoring | [02-stone-scoring.md](02-stone-scoring.md) |
| 3 | Dockage at sale | [03-dockage-at-sale.md](03-dockage-at-sale.md) |
| 4 | Rock ingestion | [04-rock-ingestion.md](04-rock-ingestion.md) |
| 5 | Downtime | [05-downtime.md](05-downtime.md) |
| 6 | Wiring | [06-wiring.md](06-wiring.md) |
| 7 | Mitigation payoff | [07-mitigation-payoff.md](07-mitigation-payoff.md) |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method/limitations: [verification.md](verification.md).

## Scorecard

| Stage | Exposed | Reachable | Functional |
|-------|---------|-----------|------------|
| 1 Orientation | yes (`stoneLoad`, field status) | yes | partial - trap state and quantity dock are not published |
| 2 Stone scoring | yes | yes | yes - computed per harvest |
| 3 Dockage at sale | yes | yes | yes - quantity and value dock reach the lot and the payable price |
| 4 Rock ingestion | partial | yes | yes - cash + condition loss; trap mitigation unreachable |
| 5 Downtime | no (not in observation) | yes | yes - out-of-service blocks orders, night pass clears |
| 6 Wiring | - | yes | yes - helpers called at harvest completion |
| 7 Mitigation payoff | partial | stone pick yes; trap no | pick works; trap cannot be engaged |
| 8 Settlement/evidence | partial | yes | dock lands in cash; no stone-specific settlement line |

## Severity summary

- High: 1
- Medium: 3
- Low: 3

See [findings-and-fixes.md](findings-and-fixes.md).
