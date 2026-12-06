# Testing prompt: Worker illness and reassignment

This prompt tests whether a seeded temporary worker illness makes that hand unavailable and whether queued work can be reassigned to another qualified worker without losing or duplicating the order.

## 1. Read the current design

Read the relevant non-test sections in `lat.md/community-welfare.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`, `lat.md/invariants.md`, and `lat.md/tool-plumbing.md`. Confirm the current public tools and source symbols before treating documentation as proof.

## 2. Adopt the scenario

Choose and record a fixed seed, ruleset, opening scenario, and horizon. Use source tracing first. Do not invoke a live model provider or run a long season unless explicitly authorized; label unprobed runtime behavior accordingly.

## 3. Trace the continuity path

1. **Illness onset** — trace the seeded Night roll and confirm onset is deterministic for the chosen seed.
2. **Availability** — verify the ill hand is excluded from work assignment and that the absence duration is bounded and persisted.
3. **Reassignment** — verify an assignment to the ill worker is rejected without changing the order, then assign it to another qualified worker.
4. **Recovery** — verify the Night pass clears an expired absence and restores availability.
5. **Observation and invariants** — check notices, worker status, and state validation across the illness and recovery ticks.

For each step trace the public action and schema, registry/availability gates, handler, persisted state, scheduler or Night caller, observation, and any wage or ledger effect. Distinguish source evidence from runtime probes.

## 4. Scope

Worker injuries and temporary illnesses remain operational staffing constraints. Do not test or assume owner injury, owner illness, household costs, retirement, succession, or death behavior.

## 5. Deliverable

Record the fixed scenario and evidence, then report any missing or misleading gate with its exact source symbol and a positive and negative regression scenario.
