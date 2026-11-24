# Remediation state

The extra-readiness remediation is implemented: publication gates fail closed, canonical state stays hash-stable, and the agent-visible prompt surface keeps decision-critical information reachable.

## Publication and validity

Release decisions now require independently verified evidence rather than self-attested values.

[[src/farmbench/validity/gates.ts#validityReleaseReport]] requires verifiers, and missing or null verifier results fail V1/V3 closed in [[src/farmbench/validity/gates.ts#evaluateFairness]] and [[src/farmbench/validity/gates.ts#evaluateArchives]]. All-null fairness knobs no longer satisfy V1. [[src/farmbench/validity/production-verifiers.ts#createProductionVerifiers]] builds real verifiers from season-seed commitment and archive verification, and [[src/farmbench/validity/publish-gate.ts#evaluatePublicationGate]] refuses to publish without them. V10 blocks one-run leaderboards. [[scripts/release.ts#RELEASE_COMMANDS]] runs validity gates before golden and stops on failure, and [[scripts/validity-gates.ts#runSelfCheck]] includes `release.publishable` in its pass decision.

## Canonical state and persistence

Hash and persistence seams now recompute truth instead of trusting cached or unversioned data.

[[src/farmbench/engine/facade.ts#stateHash]] recomputes the canonical hash so in-place session mutation cannot leave a stale value. Snapshot writes deduplicate `(run_id, tick, state_hash)` in [[src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl]], and [[src/farmbench/cli/commands/run.ts#persistScoredRun]] writes a run store, manifest and archive for scored drivers. Ledger and event rows are verified at read time through [[src/farmbench/persistence/snapshot-storage.ts#readLedgerRows]]. Canonical sequence IDs replace length-based IDs, sale quantities use [[src/farmbench/core/money.ts#assertNonNegativeInteger]], and [[src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences]] runs at commit boundaries. Provenance stays out of hashed state, keeping explicit `standard` flags bit-identical.

## Agent observability

The prompt pipeline preserves severity, enabling tools and critical fields under truncation.

[[src/farmbench/providers/prompt.ts#buildDayPrompt]] keeps the highest-severity alerts, deduplicates by id and reports dropped counts; enabling tools lead the 200-name slice. [[src/farmbench/providers/session.ts]] floors the usable window so a busy day truncates instead of aborting with zero provider calls. [[src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData]] fronts tool previews with critical deadlines and alerts, and `get_observation({mode:'delta'})` is routed through [[src/farmbench/runner/dispatcher.ts]]. The notice cap retains actionable notices first, and observation exposes storage, resume conditions, operator qualification and spatial telemetry.

## Economy, information and capacity

Settlement, information and capacity now derive from single canonical sources.

Settlement pricing uses one catalog-derived sensor residual, conflict-free forecast intervals, worked-fraction-capped applications and lien-guarded sale paths. [[src/farmbench/engine/info-network.ts#adviceObservation]] publishes a coarse error band so hidden truth is not algebraically recoverable, and information artifacts enforce dated freshness. Capacity derivation in [[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]] is single-sourced from fleet and payroll state; preemption leaves resumable orders, resume conditions are enforced in every path, and night automation uses unique notice ids.

## Baselines

Replay and reference artifacts were regenerated after these correctness fixes.

Golden replay and [[docs/reference/scripted-year-baseline.json]] were regenerated. The check verifies that published `profitable` flags agree with recomputed profit and clear the one-cent floor. Seeds 2–3 are profitable and seed 1 is unprofitable under the corrected cost model; see [[lat.md/validity-evidence.md]].
