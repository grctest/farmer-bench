# Stage 3 — Skills Certifications And Training

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | cert tools once |
| Reachable | PASS | skill 0.5 reachable |
| Executed | PASS | CDL earnable and persisted |
| Effective | PASS | exemption 150 radius applied |
| Observable/recoverable | PASS | cert observable |
| Settled/durable | PASS | gain persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `cdlGateForHaul` + `FARM_CDL_EXEMPT_MILES=150`; `HAUL_MIN_SKILL=0.5` | `src/farmbench/engine/scheduler/index.ts:181,295-300,378-391` | source-verified |
| `CERT_EXAM_IDS` includes `cdl`; `attemptCertification` cost 6000/cap 12/cooldown 7d/+0.1 | `src/farmbench/engine/workforce.ts:48-51,1104-1111,976-1099` | source-verified |

## Full trace

- **Public tool + schema.** `attemptCertification` via `manage_workforce`; `CERT_EXAM_IDS.cdl` (src/farmbench/engine/workforce.ts:1104). _[source-verified]_
- **Handler.** Cost/cap/cooldown/+0.1 (src/farmbench/engine/workforce.ts:48-51,976-1099); `cdlGateForHaul` honors exemption only inside radius. _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

CDL can be earned and stored; caller cannot forge exemption radius (catalog-derived).
