# 01 Orientation

## Scope

Read the verifier, gameability and tool-envelope docs; does the agent see what V9 must prove?

## What the docs promise

- `lat.md/validity.md#Independent verifiers` — "Gates accept verifiers so published evidence is recomputed, not trusted; V1, V3, V9 and V13 fail closed without them." V9 "recomputes the tool boundary and secret scan".
- `lat.md/validity-evidence.md#Capabilities and disclosure` — `capabilityEnforcementReport` "is the V9 evidence record: it requires both declared and exposed tool lists, measures the boundary from them, and fails closed without them (no boolean fallback)"; `measureToolBoundary` "computes sorted `undeclared` and `missing` sets instead of hardcoding `true`"; `secretExposureScan` "scans real credential values (scanning variable names is not evidence of leakage)".
- `lat.md/design-decisions.md#Gameability resistance` — evidence over claims: "publication requires collected artifacts, not prose assertions".
- `lat.md/public-api.md#Tool envelopes` — every public tool result is a discriminated envelope with `ok`, `status`, `stateHash`, `roundsUsed`.

## What the coding agent can actually see

`get_validity_status` (`src/farmbench/tools/registry/observe.ts#get_validity_status`, invoked at seed 1 in `probes/probe-01-orientation.seed1.ts`) is the only validity-facing read tool. It returns:

- `gateIds` and `strictGateIds` (V1–V13), so the agent knows V9 is `Tool-boundary security`;
- `schemaRollout` (`total: 527`, `byStatus: hand-written 112 / generated 415`);
- the *advisory* authority liveness and catalog-provenance counts;
- a `publicationCommand` string.

It does **not** return any live gate verdict, V9 evidence, tool-boundary measurement, or secret-scan result. The `get_observation` read returns a `capabilities` array, but that is farm-domain readiness (`livestock`, `machinery`, …) and says nothing about the V9 capability probes.

Runtime probe (`probe-01-orientation.seed1.out`): `get_validity_status` → `code: OK`; 521 tools available in the morning phase of a seed-1 run; 9 tools match `validity|security|boundary|capabilit|disclos|secret|audit`, of which 8 are farm security-patrol tools (`run_security_patrol`, `raise_security_alarm`, …) and only `get_validity_status` is about the benchmark gate.

## Works

- A text agent can discover that V9 exists, its name, and that `farmbench validity --profile strict` is the publication command.
- The tool envelope contract (`ok`/`status`/`stateHash`) is honoured for the read.

## Broken or missing for an AI agent

1. **V9 status is not observable through the tool surface.** The gate result only exists inside `scripts/validity-gates.ts` / `evaluatePublicationGate`; the agent playing the year cannot read whether V9 passed, which inputs it measured, or whether its own run leaked anything.
2. **The gate list is static metadata.** `get_validity_status` prints `GATE_IDS` from `src/farmbench/validity/gate-ids.ts#GATE_IDS` unconditionally, so it looks identical whether the live V9 is clean or vacuous.
3. The `authority` readout it publishes already reports `unwired: 3` and `advisory-no-caller: 5` entries, yet none of the V9/disclosure helpers are classified there (see finding F6 in [findings-and-fixes.md](findings-and-fixes.md)).

## Fix

- Extend `get_validity_status` (or add a read-only `get_validity_gate_status`) with a per-gate `{ id, pass, evidence }` block sourced from a last-collected `ValidityReleaseReport` when one exists, so an agent (not only an operator) can see a blocked V9.
- Register `capabilityEnforcementReport`, `measureToolBoundary`, `secretExposureScan`, `assertSeedDisclosure` and `promptParityGate` in `src/farmbench/validity/authority-map.ts#AUTHORITY_ENTRIES` so the published liveness readout names their real caller chains.

