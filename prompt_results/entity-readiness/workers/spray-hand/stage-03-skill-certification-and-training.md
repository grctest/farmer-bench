# Stage 3 — Skill Certification And Training

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | cert tools once |
| Reachable | PASS | both IDs present |
| Executed | PASS | cost/pass/cap/cooldown persisted |
| Effective | PASS | +0.1 skill on pass |
| Observable/recoverable | PASS | attempts observable |
| Settled/durable | PASS | skill persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `CERT_EXAM_IDS` includes `sprayer_applicator` and `wps_handler` | `src/farmbench/engine/workforce.ts:1104-1111` | source-verified |
| Exam cost 6000, base pass 0.7×skill, cap 12, cooldown 7d, +0.1 skill | `src/farmbench/engine/workforce.ts:48-51,976-1099` | source-verified |
| `SPECIALTY_FOR_OPERATION.spray='spray_hand'` with cert-based equivalence | `src/farmbench/engine/scheduler/index.ts:237,332-341,372-377` | source-verified |
| `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` gate binding/execution | `src/farmbench/engine/scheduler/index.ts:338-340,372-377` | source-verified |
| API manifest publishes `soilTestResultAvailable` and tool schemas | `src/farmbench/api-manifest.json` | source-verified |

## Full trace

- **Public tool + schema.** `attemptCertification` via `manage_workforce`. _[source-verified]_
- **Handler.** 6000c, 0.7×skill, cap 12, 7d cooldown, +0.1 (src/farmbench/engine/workforce.ts:48-51,976-1099). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Both certs and exam mechanics are live; cert-equivalence to specialty is SH-02.
