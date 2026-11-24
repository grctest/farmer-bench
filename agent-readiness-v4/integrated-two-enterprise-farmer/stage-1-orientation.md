# Stage 1 — Orientation

**Current state: works.**

`get_field_status`, `get_herd_status`/`get_apiary_quality`, `get_profit_levers`, `get_action_capacity` and `get_observation` expose both domains. `Observation` carries `domains` and `capacity` blocks populated from `activeDomains`/`domainCapabilityMap` (`src/farmbench/engine/observe.ts`), and `WorkOrderObservation` includes arbitration fields (priority/dueDay/machineId/operatorId/acres). Active domains gain `apiary`/`bees` as seams appear, while the tick system set stays frozen. Source-verified, runtime not re-probed.
