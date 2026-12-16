# Gate 4 - Propagating

Prompt `08-guardian-dogs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: dog loses deterrence (death, illness, stale walk, bad yard).
- **Engine mutation**: `src/farmbench/engine/predation.ts#assignedGuardianReduction` combines each
  assigned dog's `guardianWalkReduction` multiplicatively; `#predationRisk` uses controls +
  guardians + carcass attractance + hygiene.
- **Spread paths**: every protected herd assigned to the dog, other livestock, neighbours,
  uncollected carcasses raising disease introduction (`predationIntroductionMultiplier`), shared
  workers, owner workload.
- **Persisted**: predation events as death movements feed the disposal clock.
- **Observation**: `predationRiskView` shows band and protection effect.
- **Recovery**: reassign a fit dog, controls, disposal, hygiene.
- **Buyer gate**: protected livestock later sells through the shared gates with real losses.

Result: **PASS**.
