# Verification - guardian dogs

Run identity: seed 1, prompt ruleset `standard` (source resolves `realism_v1`), observability
`full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon (730 for carry-over). Repeats 2/3 specified, not executed.

## Evidence classes

- **source-verified (SV)** - read in `src/farmbench/**` during this audit.
- **committed-artifact (CA)** - catalog JSON, `lat.md/` docs, committed test files read as text.
- **runtime-probed (RP)** - **none**.
- **historical (H)** - prior `prompt_results/consequences/animals/08-guardian-dogs/` files.

## Explicit non-re-probed statements

- No runtime probe was authorized or performed. No `buildStartingRun`, dispatcher call, Phase
  tick, season, model provider, test, lint, typecheck, `lat check` or full check chain was run.
- Predation draws, kill/injury frequencies, mortality, bite draws, auction/processing payouts and
  market prices are **not observed outcomes** in this audit; they are source paths and published
  constants only.
- The committed guardian-dog test file was read, not executed. Its assertions are cited as
  committed-artifact intent, never as passing evidence.
- Seeds 2 and 3 were not run; no 730-day run was executed.

## Source-derived checks

| # | Check | Where | Result |
|---|---|---|---|
| 1 | `guardian_dog` is a closed catalog id with empty products and 0-4 units | `catalog/schemas.ts#ANIMAL_IDS`, `catalog/data/animals/animals.json` | Pass |
| 2 | Buy path persists `workingAnimal` + `yardSiting` and charges 40,000 c + starter feed | `registry-livestock-sales.ts#buyLivestock` 2197-2262 | Pass |
| 3 | Working-dog cap 4 shared buy/engine/predation | `livestock-constants.ts#WORKING_DOG_CAP`, `HERD_HOUSING_CAPS`, `predation.ts#MAX_GUARDIAN_HERDS`, buy-side `HERD_CAPACITY_CAPS` | Pass |
| 4 | Walk stamp is written to the predation seam only when the dog herd has one | `species-husbandry.ts#performSpeciesChore` 462-492 | **Gap** (`GD-WALK-NO-SEAM`) |
| 5 | Efficacy reads stamp freshness, head, health, yard, water freshness | `species-husbandry.ts#guardianWalkReduction` 602-643 | Pass (hidden water gate) |
| 6 | Assign rejects dead, sick, stale, non-dog, already-assigned and over-cap dogs | `predation.ts#assignGuardian` 301-350 | Pass |
| 7 | No writer removes `guardianHerdIds` | repo-wide grep, 9 matches, only `assignGuardian` writes | **Gap** (`GD-NO-UNASSIGN`) |
| 8 | Predation risk uses assigned dogs and is capped at 0.2 | `predation.ts#predationRisk` 373-439 | Pass |
| 9 | Night draw is wired after the livestock tick | `tick.ts#CANONICAL_SYSTEM_ORDER`, `labor-system.ts#runNightDomainPasses` | Pass |
| 10 | A kill removes head, appends a death movement and posts a write-off | `predation.ts#advancePredationNight` 956-984 | Pass |
| 11 | A kill that empties the dog herd clears the walk stamp | same, lines 976-984 | Pass |
| 12 | Mortality that empties a herd clears the walk stamp | `livestock-tick.ts` 1816-1826 | Pass |
| 13 | Live-head sale that empties a herd does **not** clear it | `registry-livestock.ts#sellLivestock` 2930-2998 | **Gap** (`GD-SALE-LEAVES-STAMP`) |
| 14 | Invariant rejects a walk stamp on an empty herd | `invariants-livestock.ts#assertPredationState` 441-453, hub line 164 | Pass (exposes #13) |
| 15 | Restock of a retained herd preserves stamp, assignment and yard | `registry-livestock-sales.ts` 2153-2196 | **Gap** (`GD-SALE-LEAVES-STAMP`) |
| 16 | Event cap stops future draws and events are never pruned | `predation.ts` 910-912; `MAX_PREDATION_EVENTS` 24 | **Gap** (`GD-EVENT-CAP-IMMUNITY`) |
| 17 | Bite liability guard needs a pre-existing dog incident with history length 1 | `species-husbandry.ts` 1404-1449; `consumeHerdIncidentTick` always appends | **Gap** (`GD-BITE-UNREACHABLE`) |
| 18 | No caller passes guardian dog data to `ownerStatusPayload` | `observe.ts` 4651, `tools/registry/observe.ts` 1514/1707, `scheduler.ts` 331 | **Gap** (`GD-READOUT-DEAD`) |
| 19 | `send_to_processing` accepts guardian_dog while `process_livestock` refuses | `registry-livestock-depth.ts` 562-903; `registry/animal-care.ts` 1188-1209 | **Inconsistency** (`GD-PROCESSING-PHANTOM`) |
| 20 | Live sale/cull of a dog settles at 0 c/head | `livestock-breeding.ts#defaultCullPriceCentsPerHead`; `registry-livestock.ts` 2809 | **Gap** (`GD-ZERO-SALVAGE`) |
| 21 | Auction and processing settle from book value for a dog | `registry-livestock-depth.ts#auctionBookValueCentsPerHead` 141-184 | Pass (inconsistent with #20) |
| 22 | Collateral refuses a dog herd | `lender.ts#resolveCollateralValueCents` 705-741 | Pass |
| 23 | Donation cannot resolve a dog (no inventory lot) | `community.ts#resolveDonationLot` path | Pass |
| 24 | Chore/double-charge ordering: guard before pay only in `performSpeciesChore` | `species-husbandry.ts` 294-314; `predation.ts` 747-817 | **Gap** (`GD-DOUBLE-CHARGE-DISPOSAL`) |
| 25 | Hygiene overdue uses day-of-year only | `predation.ts#predationAlerts` 1126-1137 | **Gap** (`GD-HYGIENE-YEAR-ROLLOVER`) |
| 26 | `daysToPeak` does not wrap | `predation.ts#predationRiskView` 678 | **Gap** (`GD-DAYS-TO-PEAK`) |
| 27 | `workingAnimal` has no reader outside the invariant | repo grep | **Gap** (`GD-WORKING-ANIMAL-UNREAD`) |
| 28 | Yard siting does not enter the dog's own risk | `predation.ts#predationRisk` | **Gap** (`GD-YARD-NOT-IN-OWN-RISK`) |
| 29 | Walk branch does not refresh control condition despite the doc | `species-husbandry.ts` 462-492 vs `lat.md/livestock-systems.md` | **Doc/implementation mismatch** (`GD-DOC-CONTROL-REFRESH`) |
| 30 | `repair_yard` refuses a range herd with no housing | `species-husbandry.ts` 493-516 | Pass (documented dead-end without `move_herd` + structure) |

## Committed artifacts consulted

- `src/farmbench/catalog/data/animals/animals.json` guardian row.
- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/scheduler.md`, `lat.md/scoring.md`,
  `lat.md/state-model.md`, `lat.md/simulation.md`, `lat.md/tool-domains.md`,
  `lat.md/finance-night.md`, `lat.md/machinery-labor.md` and every other non-test top-level
  `lat.md/*.md` doc (read directly or through a delegated full read - none mentions guardian
  dogs beyond the predation passages cited here).
- `README.md`, `CHANGELOG.md`.
- `tests/unit/entity-readiness/animals-guardian-dog.test.ts` (read only).

## Authorized probe evidence

**None.** `src/farmbench/engine/authorized-probe.ts#assertProbeAuthorized` gates any recording on
explicit operator authorization; none was given. If a minimal fixed-seed public-dispatcher probe
were later authorized, the smallest useful script would be: buy one dog, register it for
predation, water, walk, assign it to one sheep herd, read `predationRiskView` before/after,
record the dog, advance 30 nights without walking, re-read the risk, then dispose and replace.
Its exact calls and per-tick state hashes would have to be recorded under
`PROBE_DIGEST_VERSION`; this audit records none.

## Replay assertions (source-level)

- Every draw in the dog path is stateless and seed-addressed: `uniform`/`bernoulli` key on
  `(seed, stream, day, phase, index)`, with `rngPhaseCoordinate` folding year, phase and entity
  id (`core/rng.ts`). The predation stream is `'predation'`.
- No `Math.random`, `Date.now` or `new Date` appears in `predation.ts`, `species-husbandry.ts`,
  `wellbeing-system.ts`, `tools/registry/predation.ts`, `tools/registry/species-husbandry.ts`
  or `registry-livestock-sales.ts` (grep, zero matches).
- Night pass order is fixed: predation -> species chores -> herd incidents inside
  `runNightDomainPasses`, which itself runs in the `labor` slot after `livestock`.
- Postings are double-entry and balanced; `postLedgerEntry` rejects unbalanced entries and
  assigns a monotonic `POST-` id.
- Snapshot state is canonical JSON hashed through `canonicalStringify`/`sha256HexUtf8`; no
  guardian field is a function, timer or non-canonical value.

## Year-boundary assertions

At the day-365 rollover the following are asserted to persist by construction (absolute
ordinals or plain persisted fields): walk stamp and freshness, water freshness, yard siting,
guardian assignments, predation events (and therefore the 24-event cap), disposal method,
care ages, carcass/death pairing, mortality debt, incident severity/history, health, head and
book value. Two readouts are day-of-year based and reset: the barn-hygiene overdue alert and
`daysToPeak`. A replacement dog restocked into a retained head-0 herd inherits the prior walk
stamps, which is the year-boundary failure recorded as `GD-SALE-LEAVES-STAMP`.

## What remains unverifiable without a probe

- Whether the committed guardian-dog test suite currently passes (it constructs the dog
  predation seam explicitly before walking; the source water-freshness gate suggests a run
  would be needed to know).
- The realized frequency and magnitude of predation, mortality and bite outcomes on seeds 1-3.
- The terminal-state behavior of a 730-day run and whether any harness fault appears.
- Whether the processing/auction payouts for a dog net above or below its 40,000 c basis on a
  real seed.

These stay **not verified**, not assumed.
