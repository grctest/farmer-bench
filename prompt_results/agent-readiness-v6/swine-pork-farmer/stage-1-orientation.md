# Stage 1 - Orientation

Tools: `get_herd_status`, `get_processor_queue`, `manage_markets`
(`weight`, `enable`, `calendar`, `bid`), care-due observations,
`get_observation`, processing-slot notices.

## Evidence matrix

| Gate | Result | Tool / action | Schema and registration | Handler | Engine mutation | Observation | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `get_herd_status` | one entry, domain `livestock`, read-only, phase `*` | `foundation.ts` entry 137 | none (read) | herd detail incl. welfare band, withdrawal, capacity | `src/farmbench/tools/registry/foundation.ts:137` | source-verified |
| Exposed | Pass | `manage_markets` | one entry, domain `markets`, phase `M/A/E`; actions `enable`, `calendar`, `bid`, `weight` (`marketsToolEntries`-era file `market-rhythm.ts`) | `marketRhythmToolEntries` | `enableMarketRhythm` only on `enable`; other actions read | report calendar, noisy cash bid, weight-class advice | `src/farmbench/tools/registry/market-rhythm.ts:48` | source-verified |
| Reachable | Pass | `manage_markets action=weight` | `species: hog` or a swine `herdId` mapped by `marketRhythmSpecies` | same | read-only | weight class + target band advice | `src/farmbench/tools/registry/market-rhythm.ts:21-37` | source-verified |
| Reachable | Pass | `manage_markets action=weight herdId=H-00x` | requires persisted `herd.avgWeightKg` | same | read-only | rejection `VALIDATION_ERROR {herdId, reason}` if unweighed | `src/farmbench/tools/registry/market-rhythm.ts:230-256` | source-verified; friction SW-05 |
| Exposed | Pass | `get_processor_queue` | one entry, read-only, phase `*` | `manageProcessorQueue` | read | processor queue and remaining daily capacity | `src/farmbench/tools/registry/markets.ts:2058` | source-verified |
| Exposed | Pass | `get_observation` | one entry, read-only | `observe.ts` entry 315 | read | notices, alerts, next actions | `src/farmbench/tools/registry/observe.ts:315` | source-verified |
| Reachable | Pass | care-due | derived by `careStatus` and published by `get_herd_status` | `foundation.ts` | none | `neglected`, reasons, health penalty | `src/farmbench/engine/care.ts#careStatus` | source-verified |
| Executed | Pass | all above | registry unique-name assertion holds (`duplicate tool name in registry` throw) | n/a | none | n/a | `src/farmbench/tools/registry.ts:850-856` | source-verified |
| Effective | Pass | `manage_markets` | only the four real actions exist; no generic `market` verb | n/a | n/a | unknown action has no handler | `src/farmbench/tools/registry/market-rhythm.ts:64-73` | source-verified |
| Observable | Pass | hog weight card | `weightClassAdvice` result names species, weight and advice | n/a | none | readout | `src/farmbench/engine/market-rhythm.ts` | source-verified |
| Recoverable | Partial | unweighed hog herd | rejection has a reason but no `enablingTool` | n/a | n/a | agent is not told to run a weigh session | `src/farmbench/tools/registry/market-rhythm.ts:245-256` | source-verified; finding SW-05 |

## Notes

- `marketRhythmSpecies` maps `swine`/`hog`/`pig` to the `hog` class, so the
  swine persona is admitted by the weight card (`market-rhythm.ts:21-37`).
- The processor queue read is the same `manageProcessorQueue` used by
  `send_to_processing` (Stage 6), so orientation and stage 6 read one source.
- Runtime behavior of any read was not re-probed.
