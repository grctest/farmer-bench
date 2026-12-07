# Stage 1 — Orientation

Goal: `get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status`,
`get_bin_safety_status`; verify required certifications, worker coverage, incidents, PPE
stock, fatigue gating, filing deadlines and entry hazards.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `observeToolEntries` (`src/farmbench/tools/registry/observe.ts`) registers the status reads; `get_bin_safety_status` in `infrastructureToolEntries` |
| Reachable | Pass | phase `*`, no cash prerequisite |
| Executed | Pass (source) | reads project state; `get_safety_status` exposes required certs, coverage, incidents and notices (`lat.md/environmental-systems.md#Worker safety`) |
| Effective | Pass (source) | PPE/heat/strain disclosed by `ppeStatus`, `heatInjuryFactor`, `workerStrainExposure` (`src/farmbench/engine/observe.ts:1476-1478`) |
| Observable | Pass | notices plus enabling tools |
| Settled/durable | N/A | read-only |
| Repeatable | Pass | pure reads |

## Trace

- **Tool/schema:** status tools with no required mutation arguments.
- **Registration:** `observeToolEntries`, `infrastructureToolEntries`,
  `complianceToolEntries`.
- **Handler:** observe registry closures.
- **Engine mutation:** none.
- **Scheduler/Night caller:** `createLaborSystem` runs the nightly injury/illness rolls.
- **Persisted state/invariants:** worker certifications, injury/illness, PPE stock,
  filings (`assertStateInvariants`, `state/invariants-extra.ts:364`).
- **Observation/alert:** `labourComplianceObservation`
  (`src/farmbench/engine/observe-alerts.ts:3205`).
- **Ledger/NAV:** none.
- **Source symbols:** `observeToolEntries`, `ppeStatus`, `labourComplianceObservation`.
- **Evidence class:** source-verified.

Verdict: **fully functional (source)** for reads. Runtime: not re-probed.
