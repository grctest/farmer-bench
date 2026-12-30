# Gate 10 — Repeatable and economical

**Verdict: Partially functional** (source-verified).

The winter-wheat path is deterministic and replay-safe: all draws are keyed by
seed/day/stream, the boundary snapshot is canonical, and invariants run every
tick. A second cross-year season cannot terminate because of the year-1 window
pinning (F1); every seed repeat is observational (no runtime probe) and no
harness fault was found in the source path. Support cost is priced separately
from viability: the autumn establishment cost, spray/dry/fan costs and harvest
cost are real ledger entries, while the economics remain advisory.

## Required trace tuple

| Element | Source-verified trace |
|---|---|
| Public tool/action and schema | Full season through `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `manage_storage`, sale tools, `end_day` / `advance_one_day`. |
| Registration / availability predicate | Standard registry; phase predicates identical for every seed. |
| Handler | Work-order creators, storage, market/settlement handlers. |
| Engine mutation | Deterministic `runTick` system order (`CANONICAL_SYSTEM_ORDER`); deterministic RNG streams; no wall-clock or host-date arithmetic (`core/calendar.ts` owns the calendar). |
| Scheduler / Night caller | `createSchedulerSystem`; `createAgronomySystem`; `runTick`; invariant hub at Night close. |
| Persisted state | Full `FarmState` — clock, fields/stands, inventory, ledger, finance, machinery, structures, notices. |
| Observation / alert | `get_observation`, `get_field_status`, `get_nav_breakdown`. |
| Recovery action | Replant, dry/aerate, dispose/donate, each bounded and once-keyed. |
| Buyer / disposal gate | `settledLotPriceCents` / `buildSettlementTicket`. |
| Ledger / NAV settlement | `postLedgerEntry`; `computeNav`; `scoreFarmRun`. |
| Exact source symbols | `engine/tick.ts#runTick`; `engine/clock.ts#advancePhase`; `engine/state/invariants.ts#assertStateInvariants`; `core/canonical.ts#canonicalHash`, `#canonicalStringify`; `engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS`; `tests/unit/wheat-730d-replay.test.ts`; `docs/reference/consequence-wheat-730d-baseline.json`. |
| Evidence class | source-verified + committed-artifact. |

## Repeatability checks

- **Determinism** — the calendar is fixed March-to-February, no host `Date`
  arithmetic; weather/precip/quality draws are keyed by seed, day and stream;
  `canonicalStringify`/`canonicalHash` serialize the boundary slices.
- **Seed repeats** — the run identity calls for seeds 1/2/3 and `realism_v1`
  for winter-survival seams; the code paths are seed-independent, and no
  seed-specific branch exists for wheat (source-verified). No runtime repeat
  was executed.
- **Invariants** — `assertStateInvariants` runs on every Night close; the
  harvest summary and crop-stand invariants reject a duplicate key, a negative
  quantity and an out-of-order year.
- **Harness faults** — none found in the wheat source path; a failed stand
  returns `CROP_FAILED` rather than throwing, and a missing catalog crop is a
  typed refusal.

## Economical support vs viability

- **Real costs**: seed, planting/spray/fertilise field work, fungicide,
  harvest machine wear + rock repair, drying fuel + fee, aeration fan hours,
  storage shrink, and disposal all post to the ledger. They are bounded and
  once-keyed.
- **Advisory only**: `get_profit_levers` / `specialtyCropEconomicsBand` returns
  a clearly non-settlement band for wheat (pinned by the committed
  `crops-winter-wheat.test.ts`); no caller price or band is a settlement authority.
- **Viability**: a positive margin is not claimed from source; the reference
  year is documented as unprofitable on the canonical seeds (`docs/reference`),
  and the economics result is recorded as **not re-probed**.
- **Second season** — F1 blocks a repeated cross-year season at ≥1,095 days;
  a 730-day run (year-0 planting, year-1 harvest) terminates normally in
  source.

_Evidence identity: seed 1 (seeds 2/3 repeats), standard ruleset, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365/730-day horizon; evidence class source-verified +
committed-artifact._
