# Verification

Re-run on 2026-12-30 against the current `src/`, `scripts/` and `lat.md/` tree with fixed seed `1`. Every claim in this report is backed by a script/CLI run (`runtime-probed`) or a caller-chain trace (`source-verified`).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences (src + scripts + tests) |
|---|---|---|---|---|
| `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` | yes | yes | yes | 17 |
| `src/farmbench/validity/capabilities.ts#measureToolBoundary` | yes | yes | yes | 6 |
| `src/farmbench/validity/capabilities.ts#measureLiveToolBoundary` | yes | yes | yes | 8 |
| `src/farmbench/validity/capabilities.ts#secretExposureScan` | yes | yes | yes | 4 |
| `src/farmbench/validity/disclosure.ts#promptParityGate` | yes | yes | yes | 6 |
| `src/farmbench/validity/disclosure.ts#assertSeedDisclosure` | yes | yes | yes | 6 |
| `src/farmbench/validity/disclosure.ts#evaluateDisclosureGate` | yes | yes | yes | 6 |
| `src/farmbench/validity/disclosure.ts#buildSeedDisclosure` | yes | yes | yes | 4 (tests only) |
| `src/farmbench/validity/disclosure.ts#assertFairnessSettings` | yes | yes | yes | 1 (declaration only) |
| `src/farmbench/validity/gates.ts#ValidityGateId` | yes | yes | yes (re-exported from `gate-ids.ts`) | 20 |
| `src/farmbench/validity/gates.ts#evaluateSecurity` | yes | yes (module-private) | no | 2 |

## Source files cited

- `src/farmbench/validity/capabilities.ts` — present
- `src/farmbench/validity/disclosure.ts` — present
- `src/farmbench/validity/gates.ts` — present
- `src/farmbench/validity/evidence.ts` — present
- `src/farmbench/validity/production-verifiers.ts` — present
- `src/farmbench/validity/publish-gate.ts` — present
- `src/farmbench/validity/gate-ids.ts` — present
- `src/farmbench/validity/authority-map.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/runner/results.ts` — present
- `src/farmbench/season/cli.ts` — present
- `scripts/validity-gates.ts` — present
- `scripts/release.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/validity.md#Independent verifiers` | yes |
| `lat.md/validity.md#Publication and validity` | yes |
| `lat.md/validity.md#Capabilities and disclosure` (via `validity-evidence.md#Capabilities and disclosure`) | yes |
| `lat.md/design-decisions.md#Gameability resistance` | yes |
| `lat.md/public-api.md#Tool envelopes` | yes |
| `lat.md/tools.md#Agent tools` | yes |
| `lat.md/validity-evidence.md#Automated evidence assembly` | yes |

## Runtime probes executed (seed 1)

| Probe | Run | Result |
|---|---|---|
| `probes/probe-01-orientation.seed1.ts` | bun, exit 0 | 521 tools available; `get_validity_status` exposes gate ids only; no live V9 verdict |
| `probes/probe-02-declared-surface.seed1.ts` | bun, exit 0 | registered 527, providerVisible 534, exported 534; aliases 7; boundary `true` |
| `probes/probe-03-boundary-measurement.seed1.ts` | bun, exit 0 | synthetic undeclared detected; live lists identical (`identicalLists: true`) |
| `probes/probe-04-secret-scan.seed1.ts` | bun, exit 0 | with secret: `secret[0]:sha256:b26214f3fd98`; without: `[]`; `pass: true` on a leaking payload |
| `probes/probe-05-v9-record.seed1.ts` | bun, exit 0 | bare `declaredToolsOnly: true` → `pass: true`; production verifier security → `pass: true`; V9 gate on stub → `pass: true` |
| `probes/probe-06-seed-disclosure.seed1.ts` | bun, exit 0 | helpers pass/fail correctly; V12 with a disclosure section fails `profileParity=verifier missing`; `publishable: false` either way |
| `probes/probe-07-gate-evaluation.seed1.ts` | bun, exit 0 | all 8 fail-closed cases behave as documented |
| `probes/probe-08-evidence-and-settlement.seed1.ts` | bun, exit 0 | stub V9 passes; leak blocked only when `secrets` is supplied |
| `probes/cli-stub-v9-plain.out` | farmbench validity, exit 1 | V9 `pass: true` |
| `probes/cli-stub-v9-payload-no-secret.out` | farmbench validity, exit 1 | V9 `pass: true` with a real secret in the payload |
| `probes/cli-stub-v9-payload-with-secret.out` | farmbench validity, exit 1 | V9 `pass: false` (only with `--secret`) |
| `probes/validity-gates-selfcheck.out/.err` | `validity:gates -- --self-check`, exit 1, 20m09s | V9 `pass: true`; `releasePublishable: false`; performance tick 3695 ms > 50 ms |
| `probes/validity-gates-collect.out/.err` | `validity:gates -- --collect`, exit 1, 18m06s | V9 `pass: true`; `publishable: false`; missing V1–V5, V8, V13; `engineExploitsComplete: false` |

## Summary

- Anchors checked: 11
- Missing anchors: 0
- Zero-caller production helpers found: `buildSeedDisclosure`, `assertFairnessSettings`, `assertCapabilitiesDenied` (F6)
- lat.md references unresolved: 0
- Runtime-probed findings: F1, F2, F3, F4, F5 (partial), F7, F10, F11, F12
- Source-only findings: F6, F8, F9, F13

---

# Post-fix verification (2027-01-01)

Exact commands run after the implementation, with results.

| Command | Result |
|---|---|
| `bun prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security/probes/probe-09-postfix-boundary-and-scan.seed1.ts` | exit 0 — `declaredSourceIsAllowlist:true`, `declaredCount:558`, `exposedCount:558`, `liveBoundaryClean:true`, `injectedDetected:true`, `cleanPass:true`, `leakPass:false`, `emptyScanPass:false`, `bareBooleanPass:false`, `stubGatePass:false`, `measuredGatePass:true` |
| `bun prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security/probes/probe-10-postfix-v12-disclosure.seed1.ts` | exit 0 — `evidenceCarriesSeed:false`, V12 `pass:true` with the operator seed, `pass:false` without it (`seedDisclosure=unavailable`) and `pass:false` with a leaked seed (`seedAbsence=false`) |
| `bun run farmbench -- validity --evidence probes/stub-v9-evidence.json` | exit 1; V9 `pass:false` (`declared=0; exposed=0; secretsScanned=0; payloadsScanned=0; verified=false`) — the stub is rejected |
| `bun run farmbench -- validity --evidence /tmp/postfix-v9-measured.json --secret <canary> --public-payload '{"note":"clean"}'` | V9 `pass:true` (`declared=558; exposed=558; secretsScanned=1; payloadsScanned=1; verified=true`) |
| same with `--public-payload '{"key":"<canary>"}'` | V9 `pass:false` (`verified=false`; the leakage is detected) |
| same without `--secret` (no credential env) | V9 `pass:false` (fail closed on an unconfigured scan) |
| `bun test tests/unit/validity/v9-tool-boundary.test.ts` | 5 pass / 0 fail (new regression suite: allowlist boundary, bare boolean, empty scan, leak, V9 gate, V12 disclosure, gate-status readout) |
| `bun test tests/unit/validity/mandatory-gates-fail-closed.test.ts` | 5 pass / 0 fail |
| `bun test tests/unit/validity/profile-parity-verifier.test.ts -t "production verifier recomputes both run hashes" --timeout 60000` | 1 pass (passes only with a longer timeout on this host) |
| `bun test tests/unit/validity/evidence-assembly-completeness.test.ts` | 5 pass / 0 fail |
| `bun test tests/unit/validity/scoring-validity.test.ts -t "performance budgets and capability enforcement fail closed"` | 1 pass / 0 fail |
| `bun test tests/unit/validity/recompute.test.ts` | V9 test passes; "zero samples block the nightly report" times out at 120 s on this host (pre-existing, unrelated) |
| `bun test tests/unit/tools/tool-name-surface.test.ts` | 15 pass / 1 fail — the V9 boundary test passes; the unrelated "night discovery..." test fails on `get_info_network` |
| `bun scripts/check-security.ts` | exit 0 — "Security audit passed: 3192 files, 17 direct dependencies, 16 non-blocking finding(s)" (V9 capability probes + allowlist drift now run inside this audit) |
| `bun run docs:tools && bun run docs:tools:check` | exit 0 — "Wrote 550 tool schemas across 161 domain files"; "Tool reference docs match 550 schemas across 161 domain files" |
| `bunx biome check <12 touched files>` | no errors (3 style warnings only) |
| `bunx tsc --noEmit -p tsconfig.v9tb-check.json` (scoped: the 10 touched src/script files + the new test) | no type errors |
| `bunx lat check` | no new errors attributable to `lat.md/validity-evidence.md` (316 pre-existing repo-wide errors remain, listed by the tool) |
| `bun /tmp/v9check2.ts` (`collectEngineExploitEvidence()`) | all four engine exploits `marginHeld:true` — the V13 `DUPLICATE_EQUIPMENT` failure recorded in the original audit is gone from the current tree |

Not run (environment-limited, as instructed): the 18–20 minute
`validity:gates -- --collect` / `--self-check` sweeps and the full test suite.
The original runs remain recorded above.
