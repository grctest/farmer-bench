# Dryland / water-limited stress farmer - testing-readiness record

Prompt: `prompts/testing_prompts/08-dryland-water-limited-stress-farmer.md` (file 8 of 15).

## Scenario

- Fixed seed: `1`; one crop year; water rights, well flow, frost gates and drainage are the binding constraints.
- Evidence labels: **source-verified** (read this session), **committed-artifact** (checked-in data/reference). No **runtime probe**: FarmBench requires Bun; this environment has only Node.

## Documents

| Document | Covers |
|---|---|
| [rights-and-sensing.md](rights-and-sensing.md) | water rights, feasibility, well capacity, sensing, caller-input authority |
| [scheduling-drainage-frost.md](scheduling-drainage-frost.md) | irrigation scheduling, energy, variable rate, tile drainage, power, frost/winterisation |
| [yield-insurance-profit.md](yield-insurance-profit.md) | water stress to yield, prevented planting, profit reachability |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Headline

The water constraint is perceptible and enforceable in source: rights cap annual volume, `wellCapacityMm` applies a drought discount, feasibility is one shared gate, frost and winterisation have priced outcomes, and the ET-deficit path (not the legacy advisory stress factor) drives live yield. The open question is economic reachability of a dryland year, which cannot be answered without executing a season (not possible here).
