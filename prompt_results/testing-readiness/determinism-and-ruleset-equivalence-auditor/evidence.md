# Invariant 7 — Evidence (metamorphic / nightly / gates vs published gates)

**Verdict: PARTIAL.** Metamorphic suite and a nightly smoke run passed and all empty gates fail closed, but the V1 fairness gate does **not** fail closed when no independent verifier is supplied, and nightly determinism coverage is single-process only.

## Intent (docs)

- `lat.md/validity.md#Publication gates` — V1–V9 cover horizon, fairness, outcome handling, archives, golden coverage, reference policy, exploits, dominance, calibration, security.
- `lat.md/validity.md#Nightly harness` — seeded 20,000-example harness with driver samples and reviewable artifact.
- `lat.md/validity.md#Exploits metamorphic and counterfactual` — `METAMORPHIC_RELATIONS` and `REQUIRED_METAMORPHIC_IDS` fail closed on missing coverage.
- `lat.md/validity.md#Independent verifiers` — "Gates accept optional verifiers so published evidence is recomputed, not trusted... a missing verifier result fails closed."
- `lat.md/validity-evidence.md#Baselines` / `#Coverage and methodology` — baselines and methodology checks are pinned artifacts.

## Reality (source)

- `src/farmbench/validity/metamorphic.ts#METAMORPHIC_RELATIONS` (`:169-230`) — 12 pure relations (GDD warming, planting optimum, feed→milk/gain monotonicity, round-trip non-positive, drainage relief, frost/lodging/VPD/retention/shatter/overstock ordering). `#runMetamorphicSuite` (`:233-249`), `#REQUIRED_METAMORPHIC_IDS` (`:252-265`), `#metamorphicCoverage` (`:276-293`), `#assertMetamorphicCoverage` (`:296-305`).
- `src/farmbench/validity/nightly-harness.ts#NIGHTLY_EXAMPLE_COUNT` (`:65`) = 20,000; `#NIGHTLY_DRIVER_SAMPLES` (`:68`) = 2; `#generateHarnessSeeds` (`:98-114`) derives seeds from `canonicalHash({masterSeed})` + mulberry32; `checkEndToEndExample` (`:177-221`) compares `stateHash` of **two runs in the same process** (`:180-193`) and checks score reconciliation/snapshot hash (`:195-212`); driver determinism is `first.finalHash === second.finalHash` **in one process** (`:306-317`); `#buildNightlyArtifact` (`:357-366`) hashes the report.
- `src/farmbench/validity/gates.ts#ValidityGateId` (`:15-24`), `#evaluateValidityGates` (`:182-235`), `#validityReleaseReport` (`:238-246`) — the release report calls `evaluateValidityGates(evidence)` **with no verifiers**.
- `#evaluateFairness` (`:249-290`) — `commitmentVerified = expectedSeedSetHash === undefined || (expectedSeedSetHash !== null && expectedSeedSetHash === evidence.committedSeedSetHash)` (`:275-278`). Absent verifier ⇒ `true`; verifier returning `null` ⇒ `false`.
- `#evaluateArchives` (`:336-368`) — `if (verifyArchive === undefined) return false;` (`:350`) — same asymmetric treatment.
- `src/farmbench/validity/calibration.ts#runCalibrationSweep` (`:160-203`) measures lifecycle runs over a seed sweep and compares NAV ratios to driver bands; `#REVENUE_GUARDRAIL` (`:44`), `#B2_CALIBRATION_DOMAINS` (`:227`), `#D2_CALIBRATION_DOMAINS` (`:240`), `#CALIBRATION_BANDS` (`:309`), `#evaluateCalibrationBand` (`:1177`), `#calibrationAcceptanceGate` (`:1295`).
- `src/farmbench/engine/verification.ts#VERIFY_CHECK_OPERATIONS` (`:27-36`) and `#evaluateVerificationCheck` (`:115-…`) provide priced verification checks; no determinism role.
- Fixtures: `docs/reference/scripted-year-baseline.json:1-46` (three seeds), `tests/golden/noop-run.json:1-18` + four shards.

## Runtime evidence (seed 1, `probe-evidence.ts`; plus golden/reference probes)

| Check | Result |
|---|---|
| `runMetamorphicSuite()` | `pass:true`, 12 relations; `metamorphicCoverage().covered: true` |
| `generateHarnessSeeds('1',3)` | stable: `harness-5063b7c-91f43d61-2d7c05c8`, `harness-628559ae-d4bea066-578c3a0d`, `harness-6a8f8aae-b08eccc7-65c9cb17` |
| `runNightlyHarness({masterSeed:'1',examples:200,driverSamples:1,days:1})` | `blocked:false`, 0 example/end-to-end/metamorphic failures, 10 driver samples all deterministic and in-band, `seedSetHash a36b71223d7ddf65a294810b572b55941c14638d57ca51c82a40ebe693a1faff` |
| `evaluateValidityGates({})` | all nine gates `false` (fail closed on missing evidence) |
| V1 with `committedSeedSetHash:'TAMPERED-COMMITMENT'` and matching model evidence, **no verifier** | V1 `pass:true` |
| Same with `recomputeCommittedSeedSetHash: () => null` | V1 `pass:false` (`commitmentVerified=false`) |
| Golden 1,460 shards / reference 3 seeds | all matched current fixtures after concurrent regeneration (see `README.md`); `bun test tests/golden`, `bun run golden`, `bun run reference:check` all pass |

### Divergence against intent

`lat.md/validity.md#Independent verifiers` says a missing verifier result fails closed. The code only fails closed when a verifier is **present and returns null**: when the verifier is absent, `commitmentVerified` defaults to `true`, and `validityReleaseReport` never supplies verifiers at all. A published release path therefore **trusts a caller-supplied tampered seed commitment** for V1. The same asymmetry exists for archive verification (`gates.ts:350`).

Nightly determinism is also narrower than the audit's invariants: it compares two identical runs in one process and never varies `callId`/batching, locale, process, or ruleset.

## Cross-relevance to agent-readiness-v2

- `agent-readiness-v2/pure-tenant-farmer/stage-7-profit.md:20` — no profitability floor in `scripts/check-reference-year.ts`; consistent with V5 feasibility being evidence-based rather than a profit gate.
- `agent-readiness-v2/solo-diy-farmer/stage-7-profit.md:25-28` and `agent-readiness-v2/crops-only-farmer/stage-7-profit.md:8,20` — profit calibration unresolved; reference regenerated mid-audit to opening NAV 26,586,000¢ and seed-1 profit −5,634,594¢, so those docs' quoted 27,486,000¢/−5,549,834¢ are now stale.
- `agent-readiness-v2/README.md:21` claims the scripted grain-sale fix is absent; current `src/farmbench/runner/scripted.ts:570-594` **has** `dry_batch` + `sell_spot({scheduleHaul:true})`, and `lat.md/runner-scripts.md#Scripted farm driver:11` matches the code — the v2 claim is stale (concurrent edit).
- `lat.md/validity-evidence.md#Baselines:11` still says "profitable on one of the three seeds" in the same paragraph that says all three are unprofitable — internal doc contradiction.

## Proposed fixes (prose only)

1. In `src/farmbench/validity/gates.ts#validityReleaseReport`, require verifiers (or default `commitmentVerified`/archive verification to `false` when the corresponding verifier is absent) so `lat.md/validity.md#Independent verifiers` becomes true. Update the doc if the intent is instead "optional verifier, trusted evidence".
2. Extend `src/farmbench/validity/nightly-harness.ts#checkEndToEndExample`/`#runNightlyHarness` with metamorphic checks for `callId`/batch invariance, a cross-process hash job (different `LANG`/`LC_ALL`), and a standard-vs-realism contract check that never mixes rulesets in one comparison.
3. Reconcile stale published claims: update the `lat.md/validity-evidence.md#Baselines` "profitable on one seed" clause and the agent-readiness-v2 profit/grain-sale statements to the regenerated baseline and current scripted driver (documentation change only — fixtures were not touched in this audit).
4. Keep `assertMetamorphicCoverage` and empty-evidence gate failures as-is; they are correctly fail-closed.
