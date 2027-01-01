# FarmBench benchmark-readiness audit prompts

Fifteen focused audit prompts for the benchmark's own machinery that the other audit suites do not cover: season orchestration and publication, pilots and human baselines, the scripted runner and scenario library, difficulty/conduct/stewardship, delegation and detection, the operator dashboard and web client, the provider session loop and model-key comparability, the CLI, runner-internal caching and timelines, persistence formats/migrations, and public API manifest drift.

Together with [`../consequences/`](../consequences/), [`../environmental-prompts/`](../environmental-prompts/), [`../extra-prompts/`](../extra-prompts/), [`../plan-prompt/`](../plan-prompt/), [`../sales-prompts/`](../sales-prompts/), [`../scenario-prompts/`](../scenario-prompts/), [`../testing_prompts/`](../testing_prompts/) and [`../code-quality-prompts/`](../code-quality-prompts/), they close the gaps found by the benchmark-layer coverage audit.

Every prompt follows the six-section audit structure and is deliberately suspicious: a documented helper with no live caller, an advisory-only record, a stale view, or a guarantee that cannot change a decision is a **finding**, not a passing result. Each names a suspected seam, requires live-caller tracing, and demands evidence via file/symbol chains or fixed-seed `--seed 1` probes.

Report output goes to `prompt_results/benchmark-readiness/<category>/<slug>/`, kept separate from the other result roots so runs do not clobber each other. Run one prompt at a time.

| Category | Scope | Prompts |
|---|---|---|
| [season/](season/) | Does the season plan, seal, execute, close, pilot and anchor human baselines correctly | 3 |
| [runner/](runner/) | Do lifecycle drivers, scenario library, difficulty/conduct/stewardship, delegation and detection hold | 4 |
| [operator/](operator/) | Are the operator dashboard evidence routes and web client secure and truthful | 2 |
| [providers/](providers/) | Does the provider day loop, retry handling and model-key/session-span comparability hold | 2 |
| [cli/](cli/) | Do CLI verify, archive and replay commands round-trip correctly | 1 |
| [internals/](internals/) | Are result caches, replay timelines, persistence formats and migrations sound | 2 |
| [api/](api/) | Does the public API manifest and tool contract stay pinned | 1 |

## Prompt list

| Prompt | Lens |
|---|---|
| [season/01-season-orchestration-attempt-farmer.md](season/01-season-orchestration-attempt-farmer.md) | Season orchestration, preflight, manifests, journal and resume |
| [season/02-season-close-and-publication-farmer.md](season/02-season-close-and-publication-farmer.md) | Season close, archive seal, replacement, cost and publication reports |
| [season/03-pilot-and-human-baseline-farmer.md](season/03-pilot-and-human-baseline-farmer.md) | Pilot reports, curriculum, human cohorts and human-vs-model comparison |
| [runner/01-lifecycle-driver-and-band-farmer.md](runner/01-lifecycle-driver-and-band-farmer.md) | Scripted drivers, band coverage and NAV-band evaluation |
| [runner/02-scenario-library-and-stress-pack-farmer.md](runner/02-scenario-library-and-stress-pack-farmer.md) | Scenario library validation, stress packs, families and persona signatures |
| [runner/03-difficulty-conduct-and-stewardship-farmer.md](runner/03-difficulty-conduct-and-stewardship-farmer.md) | Difficulty scaling, conduct profile and stewardship report |
| [runner/04-delegation-and-detection-sweep-farmer.md](runner/04-delegation-and-detection-sweep-farmer.md) | Delegation records, delegation quality and detection sweeps |
| [operator/01-operator-dashboard-evidence-routes-farmer.md](operator/01-operator-dashboard-evidence-routes-farmer.md) | Server HTTP surface, auth, redaction, jobs, evidence routes and autonomy |
| [operator/02-web-client-human-play-farmer.md](operator/02-web-client-human-play-farmer.md) | Web client state, SSE, forms, routes and human-play flow |
| [providers/01-provider-session-and-retry-farmer.md](providers/01-provider-session-and-retry-farmer.md) | Provider adapters, day loop, prompt budget, retries and telemetry |
| [providers/02-model-key-and-session-span-farmer.md](providers/02-model-key-and-session-span-farmer.md) | Provider+model keying, session span, conversation buckets and resume identity |
| [cli/01-cli-verify-and-archive-roundtrip-farmer.md](cli/01-cli-verify-and-archive-roundtrip-farmer.md) | CLI catalog/smoke/leaderboard/replay/timeline/verify/archive round-trip |
| [internals/01-result-cache-and-replay-timeline-farmer.md](internals/01-result-cache-and-replay-timeline-farmer.md) | Observation/NAV caches, phase control, failure classification, replay timeline |
| [internals/02-persistence-format-and-migration-farmer.md](internals/02-persistence-format-and-migration-farmer.md) | Atomic writes, locks, persisted JSON, snapshots, archives and migrations |
| [api/01-tool-contract-and-manifest-drift-probe.md](api/01-tool-contract-and-manifest-drift-probe.md) | Public API manifest, barrels, tool envelope and version pins |
