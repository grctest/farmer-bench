# Stage 3 - Best and worst yard conditions

## Stage question

Do mud x2.5, frozen x1.6 and forced x1.5 wear multipliers apply when a mixing order is pushed through bad conditions; and does the agent see pad/trafficability and feed-condition state before committing, so a forced job is a recorded choice rather than a hidden penalty?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Mud x2.5, frozen x1.6, forced x1.5 | `src/farmbench/engine/machinery.ts:177-187`, `#weatherWearMultiplier` | source-verified | Confirmed |
| Pad water/temperature inputs | `inputs.ts:900-925` (`padWaterFraction`, `padTemperatureC`, `trafficOverride`) | source-verified | Confirmed |
| Frozen silage / soaked hay gates | `inputs.ts:940-960` (`FEED_FROZEN`, `FEED_SOAKED`) | source-verified | Confirmed |
| Muddy/frozen pad gate | `inputs.ts:961-975` (`PAD_UNTRAFFICABLE`) | source-verified | Confirmed |
| Conditions persisted on the ration lot | `inputs.ts` rationLot `tmrMix.pad`/`frozenSilage`/`soakedHay` | source-verified | Confirmed |
| Observation exposes pad/feed state | `src/farmbench/engine/observe.ts:2945-2968` (`tmrMixing`) | source-verified | Confirmed |

## Full trace

1. **Public tool** - `mix_tmr`.
2. **Schema** - `padWaterFraction`, `padTemperatureC`, `trafficOverride`, `silageFrozen`, `haySoaked`.
3. **Handler** - gates then mixes.
4. **Engine mutation** - wear with weather context; flags persisted.
5. **Scheduler/Night** - none.
6. **Observation** - `tmrMixing` counts frozen/soaked/untrafficable lots.
7. **Ledger/NAV** - fuel uplift and wear.
8. **Invariants** - condition bounded.

## Source-verified specifics and gaps

- The agent must supply the pad/feed conditions; the handler gates on them and a `trafficOverride` is the explicit forced choice, with the wear/fuel uplift recorded.
- No gap found; the only nuance is that the conditions are caller-supplied readings rather than derived from weather, so a caller could understate mud. The wear uplift is then not applied.
