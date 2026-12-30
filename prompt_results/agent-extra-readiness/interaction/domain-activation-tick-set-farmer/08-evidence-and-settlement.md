# Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that domains grow while the
tick-system set never changes, or is the capability check cosmetic?

## Short-horizon evidence (seed `"1"`, runtime-probed)

- **Real settlement, not a notice:** `manage_bees { action: "establish" }` returned `OK` with a
  persisted colony (`B-001`, value 20000c) and posted a ledger entry (apiary debit / cash credit).
  `get_observation.domains` grew from `farm, livestock, machinery, storage` to
  `farm, livestock, apiary, bees, machinery, storage`.
- **Fixed tick set:** `session.systems` and `session.expectedSystems` were the same 13 names
  before/after activation and after two `end_phase` ticks.
- **Capability check is cosmetic:** `assertDomainCapabilities` never threw, and every capability
  row satisfies `enabled → present` by construction (see
  [03-capability-validation.md](03-capability-validation.md)).
- **Determinism:** repeated sequences yield the same hash (`94c1c68f…`).

## Year-scale evidence status

A live 365-day dispatcher year with mid-season activation was **not** run. The committed seed-1
tick bench (`realism/bench/bench.json`) reports 1,460 ticks at ~2,407,858 ms (~40 min), which makes
a full live year impractical in this environment.

Committed seed-1 reference artifacts:

- `docs/reference/scripted-year-baseline.json` seed `1`: `days: 365`, `outcome: "completed"`,
  `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`,
  `profitable: false`, `harvestedCropLots: 0`,
  `finalHash: "362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b"`.
  It establishes a deterministic completed year but does not include a mid-season domain
  activation.
- `realism/bench/bench.json` seed `1` (`mode: full-year`): `ticks: 1460`,
  `totalMs: 2407857.72`, `finalStateHash: a8713b8e…` — used only as the cost bound.

## Verdict for this stage

- **Observable evidence at short horizon:** yes — domains grow from real state while the tick
  set stays fixed and ticks succeed.
- **Year-scale domain-activation evidence:** missing; the only year-scale seed-1 artifacts are
  the committed reference year (no activation) and the day-cost bench.
- **Capability check:** cosmetic, per [03-capability-validation.md](03-capability-validation.md).

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1, short) + `reference-artifact`
- Outcome: **verified short-horizon; year-scale unprobed (documented limitation)**.

