# Integrated two-enterprise farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/19-integrated-two-enterprise-farmer.md`.
Chosen pair for this audit: **cattle + crop forage** (forage -> herd -> manure
-> fields). The bee+crop pollination seam is cross-checked where the prompt's
resolved item F19-01 lives.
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

- **Technical support: supported in source, runtime not re-probed.** The two
  domains coexist in one state, advance in one canonical tick order, share the
  scheduler, and settle through one ledger and one NAV. Forage lots feed
  herds; grazing returns manure; manure returns nutrients through one
  application ledger.
- **Economic result: not established.** No fixed-seed 365-day run was
  executed.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation |
| [stage-2-shared-input.md](stage-2-shared-input.md) | 2 Shared input |
| [stage-3-partner-enterprise-work.md](stage-3-partner-enterprise-work.md) | 3 Partner enterprise work |
| [stage-4-return-flow.md](stage-4-return-flow.md) | 4 Return flow |
| [stage-5-work-order-interaction.md](stage-5-work-order-interaction.md) | 5 Work-order interaction |
| [stage-6-sales.md](stage-6-sales.md) | 6 Sales |
| [stage-7-profit-invariants-repeatability.md](stage-7-profit-invariants-repeatability.md) | 7 Profit, invariants, repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings |
| [verification.md](verification.md) | evidence and limits |

## Headline findings

- **F19-02 (Medium, preserved)** - winter forage budget alerts project demand
  from a static mid-winter species allowance instead of the herd's persisted
  ration/consumption state, and the alerts carry no enabling tool.
- **IG-01 (Low)** - `forageAlerts` entries have no `enablingTool` and no
  advisory/settlement input marker, unlike the perennial alert contract.

F19-01 (pollination settlement at harvest) is re-verified as resolved at its
current owner: the flowering-stage stand advance consumes
`canonicalPollinationFactor` with on-farm plus rented hives.
