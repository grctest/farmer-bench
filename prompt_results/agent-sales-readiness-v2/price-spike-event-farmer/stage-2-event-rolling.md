# Stage 2 — Event rolling

## Claim under audit

Does `createEventSystem` actually roll a seeded `price_spike` in a default `--seed 1` run?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `events.ts#createEventSystem:302`, `#rollEvents`, `#stageForTick` | source-verified | live TickSystem rolling/staging seeded events |
| `systems.ts#createStandardSystems:170-172` | source-verified | pushes `createEventSystem(options.events)` when catalog events supplied |
| `facade.ts` / dispatcher | source-verified | supply `catalog.events` to the system set |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Executed | event system (implicit) | `createStandardSystems` | rolls events into `state.events` | per-phase event tick | `state.events` | event alerts | n/a | `events.ts#createEventSystem`, `systems.ts:170-172` | source-verified |

The event system is wired and rolls seeded events. Whether `price_spike` specifically rolls in a given `--seed 1` run is **not re-probed**; a catalog/probability claim would need a probe. No new finding.

## Verdict

**Fully functional (source)** for event-system wiring; specific-seed roll not verified. Runtime not re-probed.

## Regression scenarios

Positive: a seeded run with an armed spike shows an active `price_spike` event. Negative: no event system is present; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
