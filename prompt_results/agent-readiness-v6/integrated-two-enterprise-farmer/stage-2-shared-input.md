# Stage 2 — Shared input

Stage verdict: **Fully functional by source**. Evidence: **source-verified** (F19-01 fixed and re-verified).

## Scope

For cattle+crop: `manage_forage` or a valid hay lot into `manage_livestock action=feed` (`mix_tmr` only for a compatible ruminant ration). For bees+crop: `manage_bees action=place` into the live crop pollination factor.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | forage/feed and bee-placement tools registered once. | source-verified |
| Reachable | Hay/hive prerequisites and domain gates. | source-verified |
| Executed | `applyForageWorkOrderCompletion`/`manageBeesPlace` write persisted inputs. | source-verified |
| Effective | `evaluateRation` consumes feed; `effectiveHives`/`pollinationFactor` read placement, and `harvestPollination` reaches `settledValueFactor` at harvest (F19-01). | source-verified |
| Observable/recoverable | Cover days and pollination readouts observable. | source-verified |
| Settled/durable | Feed inventory consumed; hive placement persists. | source-verified |
| Repeatable/economical | No parallel feed economy; placement read by crop quality/yield. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_forage`, `manage_livestock action=feed`, `manage_bees action=place`, `mix_tmr` only for compatible rations.
- **Registration and availability predicate:** `forageToolEntries`, `inputsToolEntries`, `manageBeesPlace`; domain and lot/hive prerequisites.
- **Handler:** Forage work-order completion creates hay lots; bee placement writes apiary seam.
- **Engine mutation:** `evaluateRation` reads feed lots; `effectiveHives` reads placed hives.
- **Scheduler / Night caller:** `grazeCoverCrop`/`grazePaddock` standing-cover consumption; `runTick` advances both domains.
- **Persisted state and invariants:** `assertStateInvariants` holds for shared seams.
- **Observation / alert:** Feed-cover and pollination readouts with enabling tools.
- **Ledger / NAV / settlement:** Feed inventory draw once; pollination reaches settled value at harvest.

Exact source symbols: src/farmbench/engine/forage.ts#FORAGE_CROPS / #applyForageWorkOrderCompletion; src/farmbench/engine/livestock-ration.ts#evaluateRation; src/farmbench/engine/bees.ts#pollinationFactor / #effectiveHives; src/farmbench/engine/crop-completion.ts:2127-2171.

## Positive path

Place hives and confirm `effectiveHives` plus rented hives multiply into harvest `settledValueFactor`; or trace a hay lot into feed consumption.

## Negative / guard path

Attempt a bee-only flowering effect with no placement persisted; assert no pollination value at harvest.

## Findings raised in this stage

None (F19-01 fixed and re-verified). See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
