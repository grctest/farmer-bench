# Consequence audit — consequence state contract

Static audit of whether a farm failure is represented by persisted, stamped,
replay-stable state rather than a transient flag, notice or advisory projection.
Re-derived from current `src/` and non-test `lat.md/` truth on 2026-12-28.
No `src/`, test, catalog, config or `lat.md/` file was modified. No tests, lint,
typecheck, `lat check`, full check or live provider were run.

## Overall verdict

**Partially functional.**

- **Technical support:** Mostly wired end-to-end. The contract surfaces (cause
  identity, severity, progression, spread, persistence, recovery, valuation
  refusal, settlement, observability, integrity) each have a live writer, a live
  reader, and a documented boundary for the principal paths. Three gaps remain
  (see `findings-and-fixes.md`): out-of-band field mechanical severity fields
  have no invariant bound check (F-03), and two cited hardened gates are
  exported with zero callers (F-01, F-02). Drying clears the wet-holding clock
  without retaining the prior exposure duration on non-overheated lots (F-04),
  and `HealthEpisodeState.herdId` has no referential invariant (F-05).
- **Economic result:** **Not re-probed.** No fixed-seed public-dispatcher probe
  was executed (not authorized in this pass). Static NAV/ledger settlement
  paths (`postLedgerEntry`, `computeNav`, `forcedLiquidationNav`,
  `scoreFarmRun`, `computeDetailedNav`) are source-verified only.

### Verdict split

| Result | Verdict | Basis |
|---|---|---|
| Technical support | Partially functional | Source-verified writers/readers on all ten surfaces; F-01..F-05 open |
| Economic result | Not verifiable (source-only) | No runtime probe authorized; no ledger/NAV run re-executed |

## Run identity

| Field | Value |
|---|---|
| seed | `1` (repeat seeds `2`, `3`; no runtime executed) |
| ruleset | `standard` |
| opening scenario | `standard` (canonical) |
| observability | `full` |
| livestock detail | `herd` |
| perturbation | `baseline` |
| difficulty | `standard` |
| stance | `pragmatist` |
| horizon | `365` days (carryover `730` days; `realism_v1` only where zone/grid seams matter) |

## Evidence classes

- **source-verified** — read directly in current `src/` or `lat.md/` (all
  material claims in this report).
- **committed-artifact** — a committed goldens/reference delta, used only as an
  id hint, never as runtime proof.
- **runtime-probed** — none in this pass.
- **historical** — prior `prompt_results/` audits, used only to track old
  findings in `findings-and-fixes.md`.

## Scope and method

- Every cited `src/farmbench/...#Symbol` was resolved against the current tree
  and checked for caller chains; every cited `lat.md` path was read.
- `tool-catalog.md`, `tool-plumbing.md` and `tools.md` were treated as the
  current implementation map, never as proof of runtime behavior.
- `plans/`, `future_plans/` and old prompts were not used to establish status.
- Field-level failure, degradation, spread and boundary checks were traced across
  herds, fields, inventory lots, work orders, finance and observation.

## Coverage caveats

- The prompt cites `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`
  and `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict`
  as hardened gates, but neither has a caller in `src/` (F-01, F-02).
- `assertStateInvariants` validates many domain seams; field `compaction`,
  `deepCompaction`, `sprayDamage` and `phosphorusStratification` are not in the
  hub's field-domain checks (F-03). Writers currently clamp, so this is a
  defense-in-depth gap rather than a demonstrated live defect.
- Realism-only zone/grid seams (`zoneSpray`, `gridQuality`) were checked only
  for shape ownership; no `realism_v1` runtime was launched.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
