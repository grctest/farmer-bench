# FarmBench extra audit prompts

Seven focused audit families for the parts of FarmBench that are neither a production enterprise, an environmental force, a sale path, nor a failure-path probe. Together with [`prompts/`](../prompts/), [`prompts/environmental-prompts/`](../prompts/environmental-prompts/), [`sales-prompts/`](../sales-prompts/) and [`testing_prompts/`](../testing_prompts/), they cover the benchmark's own machinery and the contracts between its systems.

Every prompt follows the six-section audit structure and is deliberately suspicious: a documented helper with no live caller, an advisory-only record, a stale view, or a guarantee that cannot change a decision is a **finding**, not a passing result. Each names a suspected seam, requires live-caller tracing, and demands evidence via file/symbol chains or fixed-seed `--seed 1` probes.

Results go to `prompt_results/agent-extra-readiness/<category>/<scenario>/`, kept separate from `agent-readiness/`, `agent-sales-readiness/` and `testing-readiness/` so runs do not clobber one another. Run one prompt at a time.

| Category | Scope | Prompts |
|---|---|---|
| [validity/](validity/README.md) | Does the benchmark measure and publish what it claims | 16 |
| [integrity/](integrity/README.md) | Are state transitions, settlement and persistence trustworthy | 14 |
| [observability/](observability/README.md) | Can the agent actually see what it needs to act | 12 |
| [operations/](operations/README.md) | Does the daily clock and work-order machinery work | 16 |
| [spatial/](spatial/README.md) | Does the zone and raster contract hold | 16 |
| [information/](information/README.md) | Is information honest, fresh and worth its cost | 16 |
| [interaction/](interaction/README.md) | Do combined enterprises coexist safely | 12 |

## What is deliberately not here

Adversarial caller-input abuse, determinism under perturbation and owner incapacity are already covered by [`testing_prompts/`](../testing_prompts/) (prompts 01, 04, 12, 13 and 15). These families complement rather than repeat those probes.
