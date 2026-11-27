# Stage 5 — Outcome

**Question:** does a fixed-seed hot week show an incident, cash and owner-capability delta, and are forged certification or PPE flags rejected?

**Source-verified analysis (no runtime probe run — `bun` unavailable).**

- **Incident delta:** the Night roll (`labor-system.ts#rollInjury`, lines 184-241) can record `heat_stress`, `strain`, `spray` or `laceration` injuries and increments a notice with `WORKER_INJURY`. The result is a worker `injury` state with `daysRemaining` of 2/4 and a `serious`/`minor` severity; this is a real state mutation.
- **Cash delta:** worker injuries produce comp claims only when the worker is insured and the claim path fires (`labor-system.ts:1103-1152`, `compClaimsCents`); the direct `recordSafetyIncident` path has no cash posting (stage 4). Owner injury instead reduces availability through `owner-health.ts#isOwnerAvailableForWork` and `community-welfare.md#Owner work capacity` (`owner-exposure.ts`, `wellbeing-system.ts#OWNER_RECOVERY_DAYS`), which is a capability delta, not a direct cash debit.
- **Forged flags:** PPE and certification are read from persisted state only — `ppeStatus(state)` in `labor-compliance.ts`, `worker.certifications` in `labor-system.ts`, and `state.safety.ppeStock` in the status tool. There is no tool argument for either; a caller-supplied PPE or certification boolean is ignored by construction. That part of the contract holds.
- **Observability failure:** an agent checking `get_safety_status` on a 35 °C day sees `heatFactor: 1` (stage 1) and `hazards` unchanged, so it cannot attribute a later comp claim to heat. Because the per-night rate for a mitigated worker is ~10⁻⁴, a single hot week under `--seed 1` is not a reliable incident generator; the benchmark cannot demonstrate the promised "hot week → incident → cash" chain from the public surface.

**Verdict:** state mutations exist, but the end-to-end outcome is probabilistic, cash is only indirect, and the visible readout is broken. **Fix:** expose live `tMaxC`/`heatFactor` in status, book incident cash directly, and publish a bounded `safetyIncidentsCents` bucket in `get_safety_status` and `get_cash_flow_statement` so the season produces attributable evidence.
