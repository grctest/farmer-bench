# FarmBench — Improvement and Implementation Plan

**Document type:** Remediation roadmap with final implementation log
**Companion:** `engineering-audit.md` (final grades and verification)
**Constraint:** strictly additive; no functionality removal; no silent change to any scored hash
**Exclusions:** no profitable-baseline work; no CI/GitHub Actions work; no test-suite execution

---

## 1. Principles

1. **Hash stability is load-bearing.** Every new simulation or capacity path is default-off; no scored constant changed on any default path.
2. **No removal.** Advisory and unwired helpers were given producers, consumers or classifications — never deleted.
3. **Reachability is not authority.** The authority map and evidence status make liveness and sourcing explicit rather than implied.
4. **Strictness is opt-in, flexibility is default.** Strict publication, strict schemas, summary invariants, chore capacity, reserved rasters and the power-availability bucket are all optional; defaults are unchanged.
5. **No decorative helpers.** A change counts only when a gate, report, artifact, telemetry path or settled path consumes it. `void` references and `typeof import` aliases are not acceptable.

---

## 2. Final grade uplift achieved

| Aspect | Before | Final | What closed the gap |
|---|---|---|---|
| Publication gate design | A− | A+ | Strict profile wired with presence-and-pass semantics over thirteen ids |
| Wired-ness of helper surfaces | C+ | A | Authority map, portable seal, schema status, reprobe, layer table all consumed |
| Evidence verifiability | B+ | A | `verifyPortableSeal` and authority/runtime/architecture evidence sections |
| Error taxonomy | A− | A | Authoritative-code-first provider attribution and opt-in schema enforcement |
| Calibration rigor | C | B+ | One sourced band plus derived evidence status in agent readouts |
| Counterfactual evidence | B− | A− | Multi-seed sweep wired to a real producer; runtime re-probe |
| Readiness-audit methodology | B | A− | Bounded fixed-seed dispatcher re-probe evidence |
| Remediation follow-through | B− | A− | Wrong classifications fixed; dead helpers wired; stale graph facts corrected |
| Scalability / resource discipline | B+ | A− | Opt-in reserved-raster kernels for the previously inert layers |
| Spatial realism fidelity | B | A− | Emergence, GDD, spray, weed, damage and q-channel advances under a flag |
| Finance and settlement depth | B+ | A− | Power-availability NAV bucket has a derived producer under a flag |
| Baselines and comparability | C+ | A− | Least-loss ranking as the evaluation signal for losing-seed cohorts |
| Agent observability | B+ | A− | Derived evidence status and least-loss summary in readouts |
| Architecture / boundary enforcement | C+ | B+ | Canonical in-code layer table plus validity evidence |
| Invariant coverage | B+ | A | Cached, opt-in per-tick summary tier |
| Documentation hygiene | C | A | Neutral prose, dedupe, unique facts migrated, index corrected, CONTRIBUTING policy |

Unchanged by design: determinism (A−), test breadth (A), exploit/metamorphic (A−), nightly harness (B), weather (B), errata (B+). CI/gate-greenness is intentionally not graded.

---

## 3. Programme log

### 3.1 Batch 1 — make the inert surfaces real

- **Authority map:** reclassified against real call sites (`sprayDepositCell`, `toCanonical`), removed the tautological exact-match shortcut, added `authorityLivenessGate()` and included its evidence in `capabilityEnforcementReport`.
- **Portable seal:** removed `preflight`, context and timeout fields, added normalised `usage`, aligned `AttemptManifest` and `RunResultRecord` to one digest, removed the `typeof import` shim.
- **Strict profile:** removed the `gates.ts ↔ evidence.ts` cycle, added an explicit `profile` option to `evaluatePublicationGate` requiring all thirteen ids present and passing.
- **Provider attribution:** authoritative code switch now precedes message heuristics; attribution wired into provider-session telemetry; aliases preserved.
- **Schema rollout:** accurate status buckets; report consumed by `validateToolArgs` under `FARMBENCH_STRICT_SCHEMAS=1`.

### 3.2 Batch 2 — evidence and simulation depth

- **Calibration:** `catalog/evidence-status.ts` derives `provisional | sourced | verified`; one real ISU-cited band upgraded to medium confidence; literals replaced across engine and tool readouts.
- **Runtime evidence:** `validity/runtime-reprobe.ts` executes a bounded fixed-seed sample through the real dispatcher; `runtimeReprobe` evidence added; `multiSeedLensSweep` wired to a real four-seed producer.
- **Opt-in realism:** default-off flags `enableReservedRasterKernels` and `enablePowerAvailabilityBucket`, new reserved-kernel module, power availability derived from real power state, parity assertion behind the flag.
- **Graph documentation:** new wiring described factually in validity, provenance, error-model, public-api and CONTRIBUTING.

### 3.3 Batch 3 — graph and evaluation close-out

- **Least-loss ranking:** `leastLossRanking`/`leastLossSummary` published as an optional season-report field; existing ranks and hashes unchanged.
- **Migrated heading neutralisation:** five "fixes"/"sweep" headings renamed with matching `@lat` comment updates; audit voice replaced by current-state prose.
- **Architecture table:** `core/layer-table.ts` and `validity/architecture-evidence.ts` make the full layer rules checkable and reported.
- **Graph close-out:** duplicated sections consolidated, unique facts migrated from the archive, stale index descriptions corrected, remaining before/after prose neutralised.

### 3.4 Final fixes

- `get_action_capacity` now applies the same opt-in chore reserve as dispatch.
- Hostless legacy locks are no longer marked reclaimable without operator verification.
- The summary-invariant flag is cached once at module load.
- Two duplicate `@lat` refs removed; public API manifest regenerated and fingerprint verified.

---

## 4. Opt-in switches introduced

| Flag / option | Default | Effect when enabled |
|---|---|---|
| `FARMBENCH_VALIDATE_SUMMARY=1` | off | Per-tick lightweight invariant checks |
| `FARMBENCH_STRICT_SCHEMAS=1` | off | Reject tools with no effective argument schema |
| `enableReservedRasterKernels` | off | Advance emergence, GDD, spray, weed, damage and q-channel layers |
| `enablePowerAvailabilityBucket` | off | Derive and publish `power.availabilityFactor` for NAV |
| `CHORE_RESERVE_OPT_IN_KEY` | off | Deduct chore hours from schedulable capacity (dispatch and readout agree) |
| `profile: 'strict'` on `evaluatePublicationGate` | `'default'` | Require all thirteen gate ids present and passing |

None changes a default hash. Promoting the simulation flags to default-on would require coordinated golden and reference regeneration and a canonical version bump; that is explicitly deferred.

---

## 5. Remaining follow-on work (bounded)

1. **Calibration sourcing:** promote further `SOURCE_REGISTER` rows with real citations; keep numeric values and hashes unchanged.
2. **Weather generalisation:** add a second regional anchor, make `variable` genuinely variable, calibrate the wet-trafficability threshold. Requires external data.
3. **External architecture gate:** mirror the canonical table into `scripts/check-architecture.ts` and enforce all layers. Requires scripts authorization; no CI work.
4. **Opt-in promotion:** enable reserved rasters and the power NAV bucket by default with a coordinated golden/reference regeneration and canonical version bump.
5. **Runtime re-probe breadth:** extend the bounded seam sample; still evidence-only.
6. **Errata consumption:** give `ERR-0001` a reader so the E3 pipeline affects a published artifact rather than remaining a demonstrated capability.

Explicitly excluded: any profitable-reference artifact or profitability-target work, and any GitHub Actions/CI construction.

---

## 6. Verification log

| Check | Result |
|---|---|
| `tsc --noEmit` | Pass after every batch and finally |
| `lat check` | Pass; one broken cross-link found after Batch 3 and repaired |
| Biome on changed files | Pass; only pre-existing notices on untouched lines |
| API manifest | Regenerated with seven new runtime exports; fingerprint verified with the project's `canonicalHash` |
| Reference-year profit string | Present byte-for-byte in `lat.md/validity-evidence.md` |
| Full test suite / golden regeneration | Not run by request; no default scored hash changed |

---

## 7. Status

| Item | Status |
|---|---|
| Final audit and grades | Complete |
| Batches 1–3 and final fixes | Complete and verified effective |
| Opt-in simulation seams | Complete; promotion deliberately deferred |
| Documented remaining follow-on work | Complete |
| Profitable baseline / CI work | Excluded by request |
| Endgame sub-A hunt and fixes | Complete and verified |

---

## 8. Endgame programme — sub-A hunt

A fourth audit pass ignored all A-or-above areas and graded previously unexamined sub-aspects. It found real bugs and inert checks across weather, agent interaction, spatial/work orders, farming-life settlement and validity. Four implementation batches (never more than four agents in parallel) closed them. All changes are additive and default-hash safe; verification used only `tsc --noEmit`, targeted Biome checks and `lat check` — no test suite was run.

### 8.1 What landed

- **Validity integrity:** release nightly harness with real minimums, seven-day engine slice and derived V11 evidence; verifier hooks that recompute V6/V11/V13 instead of trusting caller flags; executed exploit bots with measured dispatcher margins; executed metamorphic relations over varied seeds; measured lens deltas with explicit `synthetic` fallback; strict disclosure and sealed-manifest publication readers; new adapter-config digest; strict performance labels, errata evidence, replacement-chain assertion and strict layer rules.
- **Agent interaction:** persona signature checks and a falsification report; family-fidelity report, three new scenarios, second stress pack, stance and oracle opt-ins; primitive/path-preserving/protected-key observability; structured memory, critical-first signatures, content hash, all-fence parser and real `reworded` perturbation; memory reminders, ref recall, reflection option and scratchpad retention; human play fidelity options and `reflect` command; opportunity slots, strict availability, deadline observations and standing-priced spray.
- **Spatial and scheduling:** coverage dirty bits persisted and consumed; real row-overlap guard and derived column cap; headland/full-cover/resample/parity helpers; post-overlay snapshot checksum; single shard-key authority; strict resume observations; run-config-backed chore reserve and grounding delegation; structured automation activation metadata.
- **Weather:** regime-aware forecasts, honest interval coverage, trafficability and smoke-duration work windows, directional cell weather, weather-driven pest pressure and a real `variable` regime — all opt-in.
- **Farming life:** apiary overtime debit, water-class/backed manure setbacks, storage isolation pricing, forage-budget closure, genetics/grazing views, harvest intake advisory and spray standing pricing.

### 8.2 New opt-in switches

`strictResumeObservedEnabled`, `choreReserveEnabled`, `autoActivateIrrigationEnabled`, `strictLODEnforcementEnabled`, `shardParityCheckEnabled`, `coverageDrivenDirtyEnabled`, `noisyScalars`, `keyMode`, `protectedKeys`, `includeStructuredMemory`, `signatureSelection`, `maxToolNames`, `preserveDecisionSections`, `promptContentHash`, `memoryWriteCountsAsReflection`, `retainChars`, `PlayOptions`, `reservedCriticalSlots`, `strictAvailability`, `sprayStandingPricingEnabled`, `requireMinimums` release harness, `requireExecuted`, `strictAvailability` for opportunities, `climateCatalog`, `sprayTrafficable`, `activeEvents`, `windDirectionDeg`, `variableRegimeEnabled`, `forageBudgetClosure`, `waterClass` stamps, `autoActivateIrrigationEnabled`.

All default to the previously shipped behavior.

### 8.3 Next steps (only remaining sub-A areas)

1. Derive hazard triggers from the live weather stream instead of unreachable calibrated literals (`calibrated-weather.ts`, `events.ts`).
2. Implement implement-geometry polygon coverage masks (`spatial/coverage.ts`, `scheduler/work-orders.ts`).
3. Align microclimate profile identity with field centroid so frost/hail profiles are spatially coherent (`weather.ts`, `spatial/weather-field.ts`).
4. Source remaining calibration rows with real URLs/retrieval dates — external-data task.
5. Give machinery lead-time/winterisation readouts a settlement consumer (`calibration.ts`, `machinery-system.ts`).
6. Refine scripted-driver bands beyond `provisional-interim` — data review.
7. Mirror the canonical layer table into `scripts/check-architecture.ts` and enforce all layers — requires scripts authorization; no CI work.

Promoting any default-off simulation seam to default-on remains outside this pass because it requires coordinated golden and reference regeneration plus a canonical version bump.

### 8.4 Verification

| Check | Result |
|---|---|
| `tsc --noEmit` | Pass after every batch (four transient errors from interrupted agents were repaired) |
| Targeted Biome on changed files | Pass; only pre-existing warnings on untouched lines |
| `lat check` | Pass |
| API manifest | Regenerated for nine new runtime exports; fingerprint verified with the project's `canonicalHash` |
| Reference profit string | Still present byte-for-byte |
| Test suite / golden regeneration | Not run by request; no default scored hash changed |

---

## 9. Final audit programme — ungraded subsystems and wiring defects

A fifth research pass graded previously unassessed subsystems and revisited the residual A− determinism gaps. Four implementation batches (never more than four agents in parallel) closed them; all changes are additive and default-hash safe, and `lat.md/` was updated in the same wave to keep the graph in sync.

### 9.1 What landed

- **Validity wiring:** authority-map assertion is live; one consumed authority field; executed exploit/metamorphic coverage on the publication path; architecture/errata evidence attached to the capability report.
- **Option threading:** spray-standing pricing, strict LOD and shard-parity diagnostics, variable climate regimes, smoke-duration and trafficability work windows, directional cell weather and forecast truth resolvers are now derived from real state/config/callers.
- **Real bugs:** `MAX_COVERAGE_COLS` split with legacy tolerance; replay `--strict`/`--frames` parsed by the CLI router; stored transcript fingerprints derived instead of empty strings.
- **Previously test-only or dead subsystems:** season pilot diagnostics; co-op overdue-call settlement in the Night chain; contaminated-egg disposal tool; storage-pest bait action; drought outlet advisories; drift complaint authority; tax/credit/property-tax readouts; replay frame views; crop-quality sale overlays.
- **Determinism:** opt-in cached-subtree mutation verification and deep freeze, entry-path disclosure outside `FarmState`, `createSession` delegating to `enableMarketRhythm`.

### 9.2 Remaining next steps (only sub-A areas)

1. Derive hazard triggers from the live weather stream and mark unreachable declared triggers as aspirational (`calibrated-weather.ts`, `events.ts`).
2. Implement implement-geometry polygon coverage masks (`spatial/coverage.ts`, `scheduler/work-orders.ts`).
3. Align microclimate profile identity with field centroid (`weather.ts`, `spatial/weather-field.ts`).
4. Give machinery lead-time/winterisation helpers a settlement consumer (`calibration.ts`, `machinery-system.ts`).
5. Source remaining calibration rows and remove tautological script observations — external-data plus scripts authorization; no CI work.
6. Mirror the canonical layer table into `scripts/check-architecture.ts` — scripts authorization; no CI work.
7. Refine scripted-driver bands from measured multi-seed data — data review.
8. Add `scheme`/`kind`/salt-provenance fields to seed commitment publication records and harden `containsSeasonSeed` with safe stringify — hash-safe; changing commitment bytes would require republishing commitments.
9. Length-prefix internal RNG cache keys and fold `catalog.hash` into catalog-cache invalidation — hash-safe.

Promoting default-off simulation seams to default-on still requires coordinated golden/reference regeneration and a canonical version bump.

### 9.3 Final verification

`tsc --noEmit` passes; targeted Biome on changed files passes with only pre-existing warnings; `lat check` passes after the graph updates; the API manifest fingerprint still matches; no test suite was run and no default scored hash changed.

---

## 10. Final quality programme — last sub-A items closed

A sixth research pass quality-checked the previous round and regraded every remaining sub-A item. Four implementation batches (max four agents each) closed them, with `lat.md/` updated in the same wave.

### 10.1 What landed

- **Wiring repairs:** CLI `run` flags now reach `resolveRunConfig`; replay `--resume`/`--until-day` and `parseReplayOptions` make `--strict` reachable; dead validity/spatial/timeline helpers have callers or were removed; `MAX_COVERAGE_COLS` tautology corrected; duplicate advisory fields collapsed to one canonical name; inventory and graph claims corrected.
- **Physical realism:** provisional derived hazard bands with honest aspirational metadata; polygon rasterization behind opt-ins with `doneAcres` authority preserved; shared microclimate identity with opt-in grid coupling; machinery lead-time and winterisation readiness disclosures.
- **Comparability and provenance:** strict/ opt-in calibration and performance gates; retrieval-backed evidence tier, provenance gap report, self-describing architecture table parity and peer allowlist; 1:1 driver↔band coverage and paired-seed checks; side-band seed commitment scheme metadata, escaped-form leak scanning, crosswalk and safe pilot archive verification; internal cache-key hardening; optional archive-content seal at season close.

### 10.2 Explicitly not done

No published digest changed: no CANONICAL_VERSION bump, no golden/reference regeneration, no new default hashed key, no manifest seal change, no commitment-preimage change. No scripts, tests (beyond one mechanical inventory line), security, profitable-baseline, or CI work.

### 10.3 Remaining next steps

1. External data sourcing: 81 source rows lack URL/retrieval/edition and 94 remain low confidence — code cannot legitimately supply this.
2. Scripts authorization: replace tautological calibration observations and enforce the canonical layer table in `scripts/check-architecture.ts`. No CI work.
3. Data review: refine provisional-interim driver bands from measured multi-seed results.
4. Coordinated authorization: promote default-off simulation seams to default-on (golden + reference + canonical version), or reframe commitment digests (republish all commitments/V1 evidence).

### 10.4 Final verification

`tsc --noEmit` pass; targeted Biome pass on changed files; `lat check` pass after documentation updates; API manifest fingerprint verified; no test suite run; no default scored hash changed.

---

## 11. Operator evidence and scripts implementation (final increment)

### 11.1 Completed

1. **URL removal.** All 15 non-null `url` fields in `catalog/source-register.ts` set to `null`. No `http`/`www` string remains in the source register, the new evidence file or the calibration script. No web lookup was performed.
2. **Operator evidence file.** `scripts/data/calibration-evidence.json` stores all 17 supplied datasets locally with values, units and editions but no URLs.
3. **Calibration wiring.** `scripts/calibration-report.ts` sources 13 observations from the operator file and exposes `operatorEvidenceProvenance()`. Corn/soybean GDD and denitrification moved from waived to in-band; one revenue-guardrail deviation was removed. No band or engine constant changed.
4. **Architecture gate.** `scripts/check-architecture.ts` imports the canonical table, asserts parity, scans all layers, enforces the lenient rule with an explicit grandfather list, and passes over 597 files. Mirrored test and graph docs updated.
5. **Graph sync.** `lat.md/validity.md`, `validity-evidence.md`, `scripts-and-tooling.md`, `architecture.md` and `runner-scripts.md` describe the new evidence flow and gate semantics.

### 11.2 Deliberately not done

- No bounded or full driver sweep; the operator cancelled seed-run scripts and all bands stay `provisional-interim`.
- No seam promotion, canonical version bump, golden/reference regeneration or commitment republishing — held back as the final heavy steps.
- No fabricated values for `market-analyst-accuracy`/`market-analyst-bias`; the acceptance gate honestly remains blocked by those two observations.
- No URLs reintroduced anywhere in calibration data or code.

### 11.3 Next steps, if authorized later

1. Supply operator values for the two market-analyst bands to unblock the acceptance gate.
2. Map the five unit-mismatched operator datasets (forecast coverage, soil N mineralization, manure snow cover, machinery custom rates, hail-swath geometry) into matching observations.
3. Run a bounded driver sweep only if the operator changes their mind.
4. Promote seams and regenerate artifacts only with a coordinated comparability decision.

Verification after this increment: `tsc --noEmit` pass, `bun run arch` pass, `lat check` pass, manifest fingerprint verified, no scored hash changed.

---

## 12. Golden fixture reduction (operator-approved)

### Completed

1. Deleted `tests/golden/noop-run.json` and the four 365-hash shards.
2. Added `tests/golden/canary-hashes.ts` with seed, catalog hash, initial state hash, final clock and 24 consecutive-tick hashes.
3. Rewrote `tests/golden/noop-run.test.ts` to advance 24 ticks and compare every hash; retained its `@lat` spec backlink.
4. Rewrote `scripts/generate_noop_golden.ts` to emit the canary module.
5. Updated `lat.md/tests/golden.md`, `lat.md/testing.md` and `lat.md/scripts-and-tooling.md` to describe the short canary honestly, including the loss of full-year coverage.
6. Kept `package.json` scripts, release steps, `check-golden-updates.ts` and all reference-year machinery unchanged.

### Verification

`bun test tests/golden` 5/5 pass; `bun test tests/unit/scripts/check-golden-updates.test.ts` 4/4 pass; `tsc --noEmit` pass; `lat check` pass. `reference:check` exceeded the available timeout and was not completed. No engine, scoring, catalog or scored-hash change was made; only the regression fixture format changed.

### Note

The original plan called for 24 year-spanning samples over a full 1,460-tick advance. Measurement showed the realism grid costs about two seconds per phase, so a full-year regeneration would take hours. The implemented canary is intentionally short, and the documentation states that long-horizon coverage now comes from the nightly double-run, property suites and the reference-year artifact instead.

---

## 13. Final endgame programme — sub-A closure

### 13.1 Completed

1. **Performance:** hash-safe hoisting of per-cell convective and centroid work, bounded full-coordinate RNG memoization, contiguous checksum reads and zero-dirty checksum skip. Golden canary runtime fell from ~35s to ~24s with byte-identical hashes. LOD remains memory-based; the live 1m tick is still above the nominal 50ms budget.
2. **URL-free provenance:** `operator-dataset` evidence kind, 17 annotated source rows, `operator-supplied` status, 17 documented gaps retired, orphan retrieval dates cleared, content hash bound to the operator JSON, and a real consumer for the provenance map. No URLs or invented dates.
3. **Architecture gate:** pinned table fingerprint, falsifiable parity assertion, all-layer enforcement with grandfather list over 598 files; stale docs corrected.
4. **Wiring repairs:** family-fidelity and label-fidelity disclosure, explicit opportunity availability with coverage assertion, pilot repeat-based stability, engine-layer enabling-tool aliases (68/68 resolved, no engine→tools edge), non-empty timeline fingerprints, fail-closed seed disclosure, export/import verification envelopes, derived human-baseline fields, work-order capability parity, and bounded `reference:check:quick` partial mode.

### 13.2 Deliberately not changed

- No default scored hash, catalog hash, scoring policy hash, golden canary value, reference artifact, profitability flag, band value, tolerance, waiver or gate verdict.
- No new URLs, no fabricated analyst skill data, no CI work, no functionality removal, no full test suite, no full reference verification, no year-long golden generation.
- `SOURCE_REGISTER` still has zero `sourced`/`verified` rows by design under the no-URL policy; `operator-supplied` is the honest distinct tier.

### 13.3 Next steps requiring operator decision

1. Authorize an opt-in time-budget LOD or a versioned grid-resolution default (hash break + coordinated regeneration) to close the performance gap.
2. Supply a real market-analyst skill sample and rule on the `waterlogging-onset` deviation to clear the calibration acceptance gate.
3. Authorize a one-time hours-long year-spanning canary generation if exact long-horizon regression detection is required.
4. Run the full `reference:check` in an environment with several hours available.

### 13.4 Verification

`tsc --noEmit`, `bun run arch`, `lat check`, `bun test tests/golden` and the golden-update gate test all pass after the final pass.

---

## 14. Final sub-A programme

### 14.1 Completed

1. **Calibration blockers:** `CALIBRATION_ACCEPTANCE_BLOCKERS` with three typed rows, registry assertions, reconciliation and optional V8 evidence; the gate stays red honestly.
2. **Operator provenance:** shared content hash attached to 17 source rows and a fail-closed `verifyOperatorEvidenceIntegrity()` verifier; no URLs or invented dates.
3. **Advisory comparison and partial reference:** human-vs-model view keyed by `scenarioId` and domain-tagged `collectPartialReferenceEvidence()`; both non-scoring, non-ranked, never gate-promoting.
4. **Replay attribution:** event seq wrappers, ordering diagnostics, tool-call refs in `FrameDiff`, provider tool-call ids; no FarmState or result-schema change.
5. **Dead domain helpers:** water burst containment view + opt-in settlement, notice dedup report + opt-in assertion, custom hire single pricing authority + quote view.
6. **Golden canary:** catalog hash refreshed because provenance metadata is part of the catalog hash; all 24 state hashes unchanged.

### 14.2 Not implemented (recorded, not claimed)

- Opt-in time-budget LOD seam (designed, not coded).
- Errata/retention/methodology evidence consumers.
- Memory plan reminders, zone VRI view, livestock quality views, duplicate resolver cleanup.
- Any operator-supplied analyst skill data or waterlogging waiver decision.

### 14.3 Next steps requiring authorization or data

1. Authorize the time-budget LOD seam or a versioned coarser default to close the performance gap.
2. Supply real market-analyst skill data and a waterlogging decision; then retire the blocker rows.
3. Implement the remaining evidence consumers listed in §14.2.
4. Run the full `reference:check` (hours) and, if wanted, generate a year-spanning golden canary (hours).

### 14.4 Verification

`tsc --noEmit`, `bun run arch` (599 files), `lat check`, `bun test tests/golden` (5/5) and the API-manifest fingerprint all pass. No scored state hash, scoring policy hash or published reference digest changed; only the golden canary's catalog-hash pin moved to reflect the catalog provenance metadata.

---

## 15. Fresh-domain implementation wave

### 15.1 Completed

1. **Core/tool/state:** 18 documented core helpers re-exported; numeric snake_case tool aliases mirrored; two opt-in invariant validators wired; stale deadstock fallback removed; API manifest regenerated.
2. **Persistence/runner:** malformed manifest handling, opt-in strict resume, bounded transcript serialization, opt-in strict persisted-state validation, mixed memory-patch rejection, atomic provider-turn retention with requestId preservation.
3. **Finance/advice:** disaster-aid tool delegates to the engine authority; optional advice signal ref for HTA contracts; price-interval coverage and FSA receivable valuation surfaced read-only.
4. **Crop/livestock/soil:** advisory pest incidents, water seniority, WFPS scouting index, rotation diversity consumer, optional SEIR treatment ids, sire/semen/nitrogen AI inputs, residue-fate and acidification authority, containment-aware drainage, prior-year resistance flags.

### 15.2 Deferred with reasons

- Night-labour double fatigue/overtime: settlement math change requiring hash verification.
- Work-order id reuse: persistent sequence seam + hash review.
- Co-op diversified observation and status-notice figures: advisory-only, lower value.
- Machinery wear/fuel readout labelling: read-only fix, lower value.
- Previously deferred: time-budget LOD, errata/retention/methodology consumers, operator analyst data, full reference verification, year-spanning canary.

### 15.3 Verification

`tsc --noEmit`, `bun run arch` (599 files), `lat check`, `bun test tests/golden` (5/5) and the manifest fingerprint all pass. Every addition is optional, read-only, or default-identical; no scored state hash changed.
