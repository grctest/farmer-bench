# Stage 4 — Secret scan

Does `secretExposureScan` find a real credential value in a public payload, and
is it ever given one?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Scans real values, not names? | Yes: filters `secrets` by `secret.length > 0 && serialized.includes(secret)` | `src/farmbench/validity/capabilities.ts:131-143` |
| Default secrets list | Empty `[]` when none supplied | `src/farmbench/validity/capabilities.ts:324-327` |
| Secrets from CLI | `--secret` values | `src/farmbench/validity/publish-gate.ts:211`, `scripts/validity-gates.ts:558` |
| Secrets on release path | **None passed** by the `validity-gates`/`validity-publish` release steps | `scripts/release.ts:140-169` |
| Documented intent | "scanning variable names is not evidence of leakage" | `lat.md/validity-evidence.md#Capabilities and disclosure` |

## Trace

- Tool/schema: `secretExposureScan(payloads, secrets)`.
- Registration/availability: reachable from `capabilityEnforcementReport`
  and from `--self-check`/`--collect` when `--secret` is supplied.
- Handler: `secretExposureScan` (`capabilities.ts:131`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `exposedSecrets` becomes a gate input.
- Observation/alert: an exposed secret fails V9 (`gates.ts:945`).
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/capabilities.ts#secretExposureScan`.
- Evidence class: source-verified.

Verdict: **Partially functional**. The scan is correct and can fail a gate,
but the default release path supplies no secret values, so it can never
observe a leak there. See finding F13-1.
