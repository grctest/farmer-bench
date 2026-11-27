# Operations audit prompts

These prompts audit the daily machinery: the four-phase clock, Night mutation gates, work-order lifecycle, capacity binding, deterministic sorting and rasterization, zone commits, carry-over, night passes, batch rollback and agent control-plane guards.

| Prompt | Audit lens |
|---|---|
| [01-four-phase-clock-farmer.md](01-four-phase-clock-farmer.md) | A crop year advances exactly 1460 ticks in canonical system order. |
| [02-night-mutation-gate-farmer.md](02-night-mutation-gate-farmer.md) | Night blocks mutations while reads, dry runs and phase advance survive. |
| [03-work-order-lifecycle-farmer.md](03-work-order-lifecycle-farmer.md) | Status transitions are legal and terminal orders cannot be rebound. |
| [04-capacity-binding-farmer.md](04-capacity-binding-farmer.md) | Every field order binds real slots or queues without spending seed early. |
| [05-sorting-rasterization-farmer.md](05-sorting-rasterization-farmer.md) | Deterministic sorting, preemption and bounded coverage masks hold. |
| [06-zone-commit-farmer.md](06-zone-commit-farmer.md) | Per-zone effects compose exactly once into the whole-field multiplier. |
| [07-carryover-resume-farmer.md](07-carryover-resume-farmer.md) | Paused and overdue orders follow bounded resume and cancel rules. |
| [08-night-passes-farmer.md](08-night-passes-farmer.md) | Standing Night rules and nightly scheduler passes execute in order. |
| [09-batch-rollback-farmer.md](09-batch-rollback-farmer.md) | A failed batch restores state, transcript and idempotency atomically. |
| [10-locks-deadlines-dryrun-farmer.md](10-locks-deadlines-dryrun-farmer.md) | Phase locks, deadline visibility and dry-run previews protect the agent. |

| [11-overhead-reserve-capacity-farmer.md](11-overhead-reserve-capacity-farmer.md) | Overhead reserve, crew-hour slots and truck-slot bounds really constrain dispatch. |
| [12-coverage-run-cap-fallback-farmer.md](12-coverage-run-cap-fallback-farmer.md) | The logged permille fallback is driven by the RLE run and cell caps, and coverage invariants hold. |
| [13-paused-ttl-overdue-bump-farmer.md](13-paused-ttl-overdue-bump-farmer.md) | Paused orders cancel at the bounded TTL and overdue orders get only a bounded priority bump. |
| [14-qualification-daylight-gate-farmer.md](14-qualification-daylight-gate-farmer.md) | Only qualified, non-fatigued operators within daylight bind orders. |
| [15-night-asset-effects-farmer.md](15-night-asset-effects-farmer.md) | Powered, serviced assets apply their night effect and wear once per night. |
| [16-night-labour-finance-close-farmer.md](16-night-labour-finance-close-farmer.md) | Night labour, delegation and finance passes run in fixed order and fail closed on unreviewed work. |

All results go to `prompt_results/agent-extra-readiness/operations/<scenario>/`.
