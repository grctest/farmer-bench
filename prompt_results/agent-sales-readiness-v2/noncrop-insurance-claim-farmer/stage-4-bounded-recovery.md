# Stage 4 - Bounded recovery

Is the indemnity capped by the priced event magnitude rather than a caller loss figure?

- Probe command (intended): `bun run farmbench smoke --seed 1`, claim an active event on
  the insured machine with `lossCents: 999999999`, and claim with an incident id from a
  different asset.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents` :632-700,
  `#resolveNonCropLoss` :703-732.
- `src/farmbench/engine/events-breadth.ts#eventMagnitude` :56-74,
  `#eventLossCents` :128-149, `#EVENT_MAGNITUDE_CEILING` :77.
- `src/farmbench/tools/registry/insurance.ts#nonCropObservedLoss` :134-173.
- `src/farmbench/engine/emergency-response.ts#IncidentState` :306-322,
  `#INCIDENT_PLAYBOOKS` :40+.

## Verdict: works with an asset-binding gap

Works:

- A caller `lossCents` is only a hint: `resolveNonCropLoss` takes
  `min(hint, evidence.lossCents)` and reports `clamped`. The evidence is derived from
  state (`eventLossCents` for an event, the incident playbook for an incident) and capped
  by the insured asset value and the sum insured.
- Event magnitude is table-driven and ceilinged (`EVENT_MAGNITUDE_CEILING` 1.5;
  `eventLossCents` applies `min(1, magnitude)`), so a caller severity cannot inflate the
  recovery above the priced band.
- The event branch requires the event to be active, in the current year and targeted at
  the insured asset (`candidate.targetMachineId === policy.policyId`).
- An `asset`-source loss (the whole asset value with no damage record) is refused at both
  call sites because `nonCropObservedLoss` returns null for it (`NO_LOSS_RECORD`).

Gap (F68-01):

- The incident branch looks up the incident by id only. `IncidentState` carries no asset
  or machine id (`emergency-response.ts:306-322`), so an incident of any kind (e.g. a
  field flood) can back a claim on an unrelated structure or machine policy. Recovery is
  still bounded, but the evidence is not "on the insured asset" as the tool description
  promises.

Fix: stamp the affected premises/asset id on the incident at creation and require it to
match the policy's asset; otherwise refuse.

Findings: F68-01.
