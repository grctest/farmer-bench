# Diversified / ancillary-income farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/18-diversified-ancillary-income-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` (read-only).

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `1` (planned; no run executed) |
| Ruleset | `realism_v1` |
| Detail | `individual` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Evidence | source-only; runtime **not re-probed** |

## Verdicts

**Overall: Partially functional.**

- **Technical support: broad in source, runtime not re-probed.** Agritourism,
  field-to-energy, power export, digester/digestate and ancillary income all
  have live handlers, once-keyed settlement and NAV entries. One High gap
  remains in custom-work cost authority, one Medium in owner-hour accounting,
  and one Medium in energy retirement.
- **Economic result: not established.** No fixed-seed 365-day run was
  executed.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation |
| [stage-2-agritourism.md](stage-2-agritourism.md) | 2 Agritourism |
| [stage-3-field-to-energy.md](stage-3-field-to-energy.md) | 3 Field-to-energy |
| [stage-4-biogas.md](stage-4-biogas.md) | 4 Biogas |
| [stage-5-ancillary-work.md](stage-5-ancillary-work.md) | 5 Ancillary/custom work |
| [stage-6-monetization-exit-nav.md](stage-6-monetization-exit-nav.md) | 6 Monetization, exit, NAV |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | 7 Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings |
| [verification.md](verification.md) | evidence and limits |

## Headline findings

- **DI-01 (High)** - `record_ancillary_income` accepts caller-supplied
  `fuelCents`, `laborCents`, `wearCents` and `travelCents`; omitting them pays
  the full capped gross as cash with no cost posted.
- **F18-01 (Medium, preserved)** - energy retirement removes the sites
  while the decommission payable can still exceed the pooled accounts-payable
  balance it is able to discharge; the shortfall is reported but not recovered.
- **DI-02 (Medium)** - agritourism owner hours and ancillary owner-hour
  availability are not read from or written to the shared wellbeing seam, so
  the published 12-hour owner band can be exceeded.
- **Non-finding (re-verified)** - `sell_power_export` is canonical and
  `settle_power_export` is its labelled alias over one settlement engine with a
  meter-sequence once key; no duplicate-settlement risk.
