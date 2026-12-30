# 01 — Orientation

## Contract (docs)

- `lat.md/scoring.md#NAV and outcomes`: "NAV is the single source of truth for
  farm value, with bankruptcy forcing the liquidation basis"; `isBankrupt` gates
  bankrupt-state behavior across snapshots and the dispatcher.
- `lat.md/runner-internals.md#Failure classification`: terminal failures keep
  their own class, and only clean `completed`/`bankrupt` outcomes rank.
- `lat.md/finance.md#Obligations, tax, and bankruptcy`: `bankruptcyReason` is
  the single authority shared by snapshots, dispatcher and scoring; the
  read-only `get_insolvency_status` publishes the reason and forced-basis
  liquidation readout.
- `lat.md/runner-internals.md#Guards, limits, and validation`: terminated runs
  still allow `reflect` and `get_*` reads.

## Implementation trace

| Surface | Symbol | Behaviour |
|---|---|---|
| Terminal observation NAV | `src/farmbench/engine/observe.ts#buildObservation` (finance block, lines 6060-6062) | `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')` |
| Observation basis tag | `src/farmbench/tools/registry/observe.ts` `get_observation` (line 363) | publishes `navBasis: isBankrupt(state) ? 'forced' : 'holding'` |
| Terminal-safe tool list | `src/farmbench/runner/dispatcher.ts#availableTools` (line 1759) | filters out `isTerminatedCallBlocked(tool)` results |
| Reason + settlement readout | `src/farmbench/tools/registry/finance.ts#get_insolvency_status` (line 1862) | `insolvent`, `reason`, `liquidationOrder`, `recoveredCents`, `dischargedCents`, `remainingDebtCents`, `payoutCents`, `advisoryOnly` |
| Named forced window | `src/farmbench/engine/scoring.ts#forcedWindowDeadline`, projected by `buildObservation` (`deadlines`) | `forced_liquidation_window` row with `enablingTool` |

All named helpers have live callers (`bankruptcyReason` 33 references,
`isBankrupt` 17, `buildObservation` 42, `isTerminatedCallBlocked` 3 including
its definition and two dispatcher call sites).

## Fixed-seed `seed: "1"` probe

`probes/probe-bankruptcy-freeze.seed1.ts` → `.out`:

- `get_observation`: `navBasis: "forced"`, `finance.navCents: 17398468`,
  `hasBankruptcyReason: false`, `deadlines` includes
  `forced_window:0:1` (`forced_liquidation_window`).
- `get_insolvency_status`: `insolvent: true`, `reason: "insolvent"`,
  `advisoryOnly: true`, `payoutCents: 17385550`.
- `availableTools` after bankruptcy: 182 tools; `get_insolvency_status` is
  present; `plant_field`, `sell_spot`, `end_phase` are absent.
- `get_credit_status` and `get_lender_status` return `OK` but contain no
  mention of insolvency, bankruptcy, blocked state or forced basis; the credit
  payload reports `approved: true` on this insolvent state (see F3 in
  [findings-and-fixes.md](findings-and-fixes.md)).

## Assessment

- **Works:** the agent can see that a terminal outcome occurred through
  `get_observation.navBasis = "forced"` and the `forced_liquidation_window`
  deadline, and can retrieve the exact reason and liquidation order through
  `get_insolvency_status`.
- **Missing / misleading:** the normal observation does not carry
  `bankruptcyReason`, so orientation requires an extra call; the credit/lender
  surface neither reports the terminal freeze nor withholds a positive credit
  decision.
- **Evidence class:** `docs-cited` + `source-verified` + `runtime-probed`.

