# Disaster double recovery farmer

Audit of `prompts/testing_prompts/38-disaster-double-recovery-farmer.md` against the current tree on 2026-12-29.

**Seed probe:** `createRun({ seed: '1' })` with the public tool registry. No live model provider was invoked.

## Verdict

> **Current status (2026-12-30): Pass — all six findings implemented and verified.**
> See [Post-implementation verdict](#post-implementation-verdict-2026-12-30) below.
> The audit verdict immediately following is preserved as original evidence.

**Original audit verdict — Fail — one high-severity recovery-stacking path found; the other four checks pass or pass with caveats.**

| Check | Verdict | Summary |
|---|---|---|
| 1. Damage applied once | **Pass** | Weather factors enter the stand's daily quality product once per phase; filing a crop-loss notice and a disaster-aid claim leaves the stand byte-identical. |
| 2. Recovery ceiling | **Fail (High)** | `claim_prevented_planting` does not check the shared per-event ceiling. With a 10-acre flood event, feed aid paid 120,000c (the cap) and a prevented-planting claim added 364,320c more, pushing the recovery bucket to 484,320c (4.04× the cap). |
| 3. Aid documents | **Pass with hardening gap** | Public path requires a state-backed filing and the 30-day notice; missing docs reject with `MISSING_DOCUMENT`. `evaluateDisasterAid` itself trusts caller-supplied `requiredDocuments`, and `file_disaster_aid_documents` demands both feed and grazing documents while `get_disaster_aid_status` advertises only the kind-specific pair. |
| 4. Event loss bound | **Pass (bounded), doc mismatch** | `eventLossCents` clamps magnitude to 1 and compound factor to 2, so loss is bounded at 2× exposure. The doc's "never exceeds the quoted exposure" claim is false for compound cases (100,000c exposure produced 150,000c with `compoundFactor=2`). |
| 5. Response is advisory | **Pass** | `scoreEventResponse` is pure; incident responses cost only their playbook fee, and an overdue incident still posts an unmitigated loss after a response. |

## Report contents

- [verification.md](verification.md) — method, anchors, tests and raw probe matrix
- [01-damage-once.md](01-damage-once.md)
- [02-recovery-ceiling.md](02-recovery-ceiling.md)
- [03-aid-documents.md](03-aid-documents.md)
- [04-event-loss-bound.md](04-event-loss-bound.md)
- [05-response-advisory.md](05-response-advisory.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Evidence classes

- `source-verified` — symbol/source inspection of current files and `lat.md` anchors.
- `runtime-probed` — fixed-seed state and public-tool invocation via `createRun({ seed: '1' })`.
- `unit-test-verified` — existing `bun test` suites cited in verification.md.

## Post-implementation verdict (2026-12-30)

**Pass — all six findings are implemented and verified.**

| Finding | Severity | Status |
|---|---|---|
| 1. Prevented-planting stacks past shared cap | High | Implemented and verified |
| 2. Insurance-only settlement ignores shared ceiling | Medium | Implemented and verified |
| 3. `evaluateDisasterAid` trusts caller document lists | Medium | Implemented and verified |
| 4. Filing tool vs status readout document mismatch | Medium/Low | Implemented and verified |
| 5. `eventLossCents` doc vs 2× compound bound | Low | Implemented and verified |
| 6. `cropClaimReadiness` hides missing documents | Low | Implemented and verified |

The original audit tables above are preserved as historical evidence. Fresh
verification commands and the post-fix seed-1 probe results are recorded in
[verification.md](verification.md) and
[findings-and-fixes.md](findings-and-fixes.md).
