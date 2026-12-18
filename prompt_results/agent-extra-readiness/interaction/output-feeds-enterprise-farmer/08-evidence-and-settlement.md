# Stage 8 — Evidence and settlement: does a fixed-seed 365-day year produce observable, once-settled output?

**Contract (docs).** `lat.md/simulation.md#Phase clock` and `#Tick ordering`:
365 days × 4 phases = 1,460 ticks in one ordered tick; `lat.md/scoring.md` and
`lat.md/design-decisions.md#Evidence over claims`: publication requires collected
artifacts, not prose; `lat.md/enterprise-economics.md#Final energy settlement
guards` requires once keys for energy/biogas/export settlement.

**Runtime probing.** Per operator instruction this audit ran **no tests and no
fixed-seed dispatcher probe**. Behaviour below is derived from static file/symbol
evidence only; the `--seed 1` persona loop was not re-executed.

**What works (source-verified settlement evidence).**

- Deterministic tick order: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`
  and `runTick` (simulation.md:17-23) with night-close invariant checks;
  seed-addressed draws (`src/farmbench/core/rng.ts#RNG_STREAMS`) make any future
  probe replayable.
- Cross-enterprise once keys are real: `biogas-settlement:`, `energy-settlement:`,
  `power-export-settlement:`, `decommission-book:`/`decommission-discharge:`
  (`src/farmbench/engine/diversified-enterprises.ts:446-477, 746-784, 1272-1277`;
  `src/farmbench/engine/power-system.ts:619-624, 630-755`).
- Value-added and post-harvest settlement are observable: each batch has an id,
  source/output lot ids, processed kg, shelf life and spoilage share, published
  by `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts:180-304`)
  and `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` (2304-2423);
  `src/farmbench/engine/observe.ts#observationLineage` (3579-3621) exposes one
  source→output row per mint, and `recordNightNotice` mirrors expiry/cure
  deadlines onto the wall (348-389).
- Each sale path posts a cash/crop-sales ledger entry through the engine's shared
  settle helpers after all gates pass; full consumption removes the sold lot, so
  a second sale of the same id returns `NO_SUCH_LOT`/`UNKNOWN_LOT`.

**What is broken / missing for an agent.**

- **H1 (High).** `settle_specialty_contract` posts real cash from a graded lot
  without the graded sale gate, so "settled once, settled clean" is not
  guaranteed at that outlet (`src/farmbench/tools/registry/markets-specialty.ts:807`,
  928-980, 1186-1287, 1552-1601).
- **M1 / M2 (Medium).** Provenance (source herd) is lost at value-added
  processing and absent on graded lots, so the withdrawal evidence a settled
  output carries is either over-broad or inert — the settlement cannot be
  reconciled to a specific source herd.
- **L5 (Low).** No committed end-to-end `--seed 1` dispatcher probe exists.
  `docs/reference/scripted-year-baseline.json` is a NAV-only year baseline; the
  mint-once/consume-once/settle-once guarantee is asserted only in unit-scope
  checks, not as a single observable season trace. This audit did not re-probe
  runtime, so no observed result can be reported.
- **L6 / L7 (Low).** Advisory helpers with no live caller
  (`creditStandalonePowerSurplus`, `elevatorSettlementCents`) appear in public
  surfaces but cannot change cash — exactly the "advisory-only record" the prompt
  says to treat as a finding.

**Fix.** Apply H1/M1/M2 fixes in [findings-and-fixes.md](findings-and-fixes.md),
then add the `--seed 1` dispatcher probe (L5): build a line, produce a raw lot,
process it, sell the finished good, attempt to re-sell the source id, and assert
source removed once, output settled once, no zero-quantity residue, and cash
equal to the engine register-derived revenue. Deprecate or wire the dead helpers
(L6/L7).

**Findings referenced:** H1, M1, M2, L5, L6, L7.
