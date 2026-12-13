# Stage 1 - Orientation

Does the status and offer tool disclose offerings, season, headcount gate and the policy
requirement?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then
  `get_enterprise_status` and `offer_agritourism {offeringId: "u_pick", heads: 60}`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (read-only path; source-only audit).

## Source symbols inspected

- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` - the
  `offer_agritourism` entry :150-190 and `get_enterprise_status` :421-560.
- `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` :35-76,
  `MAX_AGRITOURISM_HEADS_PER_DAY` :264, `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` :266,
  `MAX_AGRITOURISM_EVENTS` :258.

## Verdict: advisory-only

Works:

- `get_enterprise_status` returns the persisted events and the full
  `AGRITOURISM_OFFERINGS` map, so the agent can read each offering's label, price per
  head, labour minutes, per-offering max heads, season start/end and standing delta.
- The offer tool names the season and headcount in its description and returns the engine
  revenue on success.

Missing:

- The status does not report the non-crop policy requirement or current coverage versus
  the per-head exposure, the aggregate daily caps (80 heads, 8 owner-hours), or the
  standing factor applied to gross. An agent cannot see the gates it must satisfy before
  trying, and must discover them by failure (`INSURANCE_REQUIRED`, `CAPACITY_EXCEEDED`).
- `offer_agritourism` accepts no `heads` default warning: omitting `heads` silently hosts
  a one-head event (`numberArg(input, 'heads', 1)`, diversification.ts:172).

Fix: add a `gates` block to the enterprise status (season window, remaining heads and
owner hours, required liability cover and whether an active policy meets it, standing
factor) and require `heads` explicitly.

Findings: F66-03, F66-04.
