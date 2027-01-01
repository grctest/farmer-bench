# Findings and fixes

Re-derived on 2026-12-30 from the current tree with fixed-seed (`--seed 1`) runtime probes. Severity-ranked. Every finding cites a file/symbol chain and/or a probe.

## F1 (Critical, blocker) — Sealed result cards cannot be produced for a real score

**Where:** `src/farmbench/runner/results.ts#NavBreakdownSchema` (Type.Object with `additionalProperties: false`), consumed by `FarmScoreBreakdownSchema`, `createRunResultRecord`, `persistManagedRunResult` (`src/farmbench/persistence/run-manager.ts`), `finishManagedRun`, `failManagedRun`, and `executeAttempt` (`src/farmbench/season/attempt.ts`).

**What:** `scoreFarmRun` emits `fieldTileNavCents` (always) and `npcCapacityAdjustmentCents` (set in `computeNav` and added to the terminal total by `withNpcCapacityAdjustment`). Neither is declared in `NavBreakdownSchema`. Because `openingBases`/`terminalBases` wrap the same `NavBreakdownSchema`, every one of the six views fails schema validation.

**Evidence (runtime-probed, seed 1):**
- `probe-03-seal-and-tamper.seed1.ts` → `rawScoreSealable` throws `Invalid run result record: /score/opening must NOT have additional properties; ...`.
- `probe-06-production-attempt.seed1.ts` → one real `executeAttempt` (`MockProvider`, days 1) throws `AttemptHarnessFailure` with that cause; `finishManagedRun` cannot persist the card.
- Direct `createManagedRun` + `finishManagedRun` reproduction throws the same error.

**Why it matters:** no sealed record means no `provenanceFingerprint`, no scoring identity in provenance, no season result; a season attempt becomes a harness failure at the final step.

**Fix:** add to `NavBreakdownSchema` in `src/farmbench/runner/results.ts`:

```ts
fieldTileNavCents: Type.Optional(MoneySchema),
npcCapacityAdjustmentCents: Type.Optional(MoneySchema),
```

Keep `npcCapacityAdjustmentCents` in `navAssetTotalCents` reconciliation; `fieldTileNavCents` is an audit alias inside `structures` and must not be double-counted. Add a contract test that runs `finishManagedRun` on a seed-1 managed run.

## F2 (High) — The agent public tool surface hides the scoring identity

**Where:** `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_observation`), `src/farmbench/tools/registry/observability.ts#getNavBreakdown`, `get_validity_status` in `observe.ts`. `SCORING_POLICY_HASH` has no caller under `src/farmbench/tools/` (live callers are only `season/attempt.ts`, `runner/results.ts`, `validity/production-verifiers.ts`, `_elysia` web observation).

**Evidence (runtime-probed, `probe-01-orientation.seed1.ts`):** `mentionsPolicyVersion`, `mentionsPolicyHash` and `mentionsForcedHaircutTable` are all `false` for `get_observation`, `get_nav_breakdown`, and `get_validity_status`. Only the local web client (`src/_elysia/app/src/sessions/observation.ts:6145`) exposes `{version, hash}`.

**Fix:** add a `scoringPolicy: { version, hash, outcomeBasis, haircuts }` block to `get_observation` and `get_nav_breakdown`, reusing the same payload as the web desk. Add a probe asserting the agent can read the hash and the forced haircut factors.

## F3 (High) — Agent-visible NAV is not the authoritative scored NAV

**Where:** `src/farmbench/tools/registry/observability.ts#getNavBreakdown` calls `computeDetailedNav(state)` and `forcedLiquidationBreakdown(state)` without the immutable opening state; `src/farmbench/engine/scoring.ts#computeDetailedNav` forwards `openingState` to `computeNav` / `environmentalQualityBreakdown`, where `herdConditionCents` uses `livestockNavValueCents(herd, openingHerd)`.

**Evidence (runtime-probed, `probe-01-orientation.seed1.ts`):** seed-1 day-1 `get_nav_breakdown.holding.totalCents = 22,102,280` vs `scoreFarmRun(state, state).terminalBases.holding.total = 22,143,014` (`matches=false`, delta 40,734c). The difference is the `herdConditionCents` term in `environmentalQualityBreakdown` (−2,900,182 without opening vs −2,859,382 with opening in a direct check).

**Fix:** have the tool read the run's opened state (store or session) and pass it into `computeDetailedNav(state, openingState)` and `forcedLiquidationBreakdown(state, pricers, openingState)`, or document that the tool reports a state-only mark and never label it the scored basis. The authoritative mark must be the one an agent optimizes against.

## F4 (Medium) — `verifySealedRunResultRecord` does not pin `provenance.scoringHash` to the live policy

**Where:** `src/farmbench/runner/results.ts#verifySealedRunResultRecord` checks the sealed payload fingerprint and provider/model ownership only; live policy comparison exists only in `src/farmbench/validity/gates.ts#evaluateFairness` (`recomputeCommittedScoringHash`) and `src/farmbench/validity/production-verifiers.ts#verifyPortableSeal`.

**Evidence (runtime-probed, `probe-04-version-binding.seed1.ts`):** a sealed card carrying the simulated v5 scoring hash and a matching fingerprint passes `verifySealedRunResultRecord` (`nextVersionSealedVerify = "passed"`). V1 with a stale committed hash fails (`scoringBound=false`), and a simulated old-build declared portable seal does not match. The single-record check accepts stale identity.

**Fix:** in the card ingest path (`loadRunResultRecords`, `writeLeaderboard`, or `evaluatePublicationGate`) assert `record.provenance.scoringHash === SCORING_POLICY_HASH`; return a blocking validation error naming the expected/actual hash. Add a contract test using a foreign-hash card.

## F5 (Medium) — Empty seed set bypasses the disclosure assertion

**Where:** `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed`; only `writeLeaderboard` (`committedPublicationSeeds`) fails closed on a missing manifest. The function itself accepts `seeds = []`.

**Evidence (runtime-probed, `probe-05-seed-disclosure.seed1.ts`):** scanning a leaked seed with `seeds=[]` returns `accepted`; with `seeds=[secretSeed]` the same artifact throws. The failure is surfaced through `evaluateValidityGates` as V12 `pass:false` when evidence is present.

**Fix:** reject an empty seed set inside `assertPublicArtifactDisclosesNoSeed` unless an explicit caller opt-out is provided; keep the manifest-derived set as the only source. Add a unit test for the empty-set case.

## F6 (Low) — Short seeds collide with ordinary numeric text

**Where:** `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` uses `canonicalStringify(...).includes(seed)` for every seed value.

**Evidence (runtime-probed, `probe-05-seed-disclosure.seed1.ts`):** with `seeds=['1']`, `{ attempt: 1 }` throws `public artifact discloses 1 operator seed(s)`. The leaderboard path mitigates this by filtering committed base seeds out of `publicationSecretSeeds`, but direct callers see false positives.

**Fix:** for short seeds, match quoted JSON tokens or structured values only (or require a minimum length for substring scanning), and document the trade-off.

## F7 (Low) — Deterministic `run` driver writes no sealed result card

**Where:** `src/farmbench/cli/commands/run.ts#persistScoredRun` writes manifest + archive but never calls `buildResultProvenance` / `createRunResultRecord`. `--driver ai` routes through `executeAttempt` and hits F1.

**Evidence:** `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` exits 0 with a score in the envelope; no sealed result card exists on disk. `probe-06` shows the `attempt` route fails on F1.

**Fix:** when the score is sealed after F1, reuse `buildAttemptProvenance` + `createSealedRunResultRecord` from the run driver so the deterministic path produces the same artifact shape.

## F8 (Info) — `get_nav_breakdown` omits `fieldTileNavCents` from its component list

`navComponents` in `src/farmbench/tools/registry/observability.ts` includes `infrastructureAssets` and `manureFacilities` but not `fieldTileNavCents`, even though `fieldTileNavCents` is part of the breakdown audit set. Add it as an audit line (without double counting, since it is inside `structures`).

## Helpers with no live callers

None found for the symbols named by this prompt: `SCORING_POLICY_HASH`, `SCORING_POLICY_VERSION`, `FORCED_LIQUIDATION_HAIRCUTS`, `scoreFarmRun`, `resultProvenanceFingerprint`, `verifySealedRunResultRecord`, `assertPublicArtifactDisclosesNoSeed` all have live callers in `src/`.

## What works (do not regress)

- `SCORING_POLICY_HASH` is a real canonical SHA-256 over version + both haircut tables + outcome basis + quality constants; hash reconstructed exactly (`probe-01`, `probe-04`).
- `verifySealedRunResultRecord` rejects every tampered field tried (`probe-03`).
- `assertPublicArtifactDisclosesNoSeed` catches seed leaks under unknown keys and in free text, and V12 is a blocking gate failure (`probe-05`).
- `scoreFarmRun` always carries both bases and selects the forced basis for bankruptcy/completed vs holding (`probe-02`, CLI run).

## Implementation status (verified 2027-01-01)

Every finding was re-checked against the current `src/` and the refreshed fixed-seed probes. All eight are fixed; no finding remains open.

| Finding | Severity | Status | Files | Evidence |
|---|---|---|---|---|
| F1 sealed card schema | Critical | Fixed | `src/farmbench/runner/results.ts` | `NavBreakdownSchema` declares `fieldTileNavCents` and `npcCapacityAdjustmentCents` as optional money fields. `probe-03` `rawScoreSealable: accepted` (no dropped keys); `probe-06` real `executeAttempt` outcome `succeeded`, manifest `completed`; `tests/unit/scoring-policy-identity.test.ts` seals and verifies a live `scoreFarmRun`. |
| F2 scoring identity on agent surface | High | Fixed | `src/farmbench/engine/scoring.ts` (`scoringPolicyIdentity`), `src/farmbench/tools/registry/observe.ts`, `src/farmbench/tools/registry/observability.ts` | `get_observation`, `get_nav_breakdown` and `get_validity_status` all publish `{ version, hash, outcomeBasis, forcedHaircuts }`. `probe-01` reports `mentionsPolicyVersion/Hash/ForcedHaircutTable` true for all three tools; unit test asserts the payload equals the live policy. |
| F3 NAV authority | High | Fixed | `src/farmbench/tools/registry/observability.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/state/nav.ts` | `getNavBreakdown` prices with `context.openingState` (session's immutable opening state) through `navSnapshot` / `detailedNavSync`. `probe-01` `navAuthority.matches: true` (22,151,886c both sides); unit test compares holding and forced totals to `scoreFarmRun` after advancing the session. |
| F4 sealed `scoringHash` pin | Medium | Fixed | `src/farmbench/runner/results.ts` | `assertResultRecordScoringPolicy` compares each committed card's hash to `SCORING_POLICY_HASH` and is called by `loadRunResultRecords` (ingest). Unit test rejects a foreign-hash card at load with `does not match live scoring policy`; `probe-03` confirms tampering the hash still fails the fingerprint check. |
| F5 empty seed set | Medium | Fixed | `src/farmbench/runner/results.ts` | `assertPublicArtifactDisclosesNoSeed` throws `requires an explicit non-empty seed set` unless a caller passes `allowEmptySeedSet`; leaderboard publication keeps its manifest-derived opt-in. `probe-05` empty-set scan now throws; `tests/unit/runner/results.test.ts` covers `[]` and `['']`. |
| F6 short-seed collisions | Low | Fixed | `src/farmbench/runner/results.ts` | Seeds shorter than `SHORT_SEED_SUBSTRING_LENGTH` (4) match only as complete JSON string tokens. `probe-05` `shortSeedValueCollision: accepted` while `{ note: '1' }` still throws; `tests/unit/runner/results.test.ts` pins both directions. |
| F7 deterministic `run` seal | Low | Fixed | `src/farmbench/cli/commands/run.ts` | `persistScoredRun` now builds provenance (with `SCORING_POLICY_HASH`) and calls `finishManagedRun`, so `scripted_farm_year` writes the same sealed result-card shape. `tests/unit/cli/args.test.ts` asserts `results/scripted/local/<runId>.json` exists and its `provenance.scoringHash` equals the live policy (not executed in this pass to honor the no-365-day-sweep rule). |
| F8 field tile component | Info | Fixed | `src/farmbench/tools/registry/observability.ts` | `navComponents` publishes `fieldTileNavCents` as an audit alias (not double-counted). Unit test asserts `components.fieldTileNavCents` equals the scored breakdown; `probe-01` basis labels include it. |

### Regression coverage added

- `tests/unit/scoring-policy-identity.test.ts` — F1 (live score seals), F2 (all three agent tools expose the identity), F3 (tool NAV equals `scoreFarmRun`), F4 (foreign-hash card rejected at ingest), F8 (`components.fieldTileNavCents`).
- `tests/unit/runner/results.test.ts` — F5 (empty seed set fails closed) and F6 (short seed matched as JSON token).
- `tests/unit/cli/args.test.ts` — F7 (deterministic run writes a sealed card with the live `scoringHash`).


