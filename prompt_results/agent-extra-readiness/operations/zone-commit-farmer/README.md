# Zone-commit farmer — agent-readiness audit (re-run)

**Lens:** per-zone effects compose exactly once into the whole-field multiplier.
**Persona:** an AI agent that books/activates a multi-zone field work order, lets the four-phase
clock advance it, watches whole-field state after each zone commit, and retries a completion to
test idempotency — driven only by the public tool surface and source evidence (no live model
provider, no test runs, no fixed-seed dispatcher probe re-executed).

**Verdict: READY-WITH-GAPS.** Exactly-once zone composition is live, observable and correct at
the field-effect level:

- `applyZoneCompletion` is called from a live scheduler tick (`scheduler/index.ts:1147`), not
  merely published (`lat.md/scheduler.md#Coverage encoding and zone commits`, lines 35–41).
- The commit bit + `newlyCompletedZones` gate make a re-commit a strict no-op, and the legacy
  whole-field completion is explicitly skipped on zoned C-owned orders so a zone factor cannot be
  applied twice (`scheduler/index.ts:2588–2594`).
- The composition math `legacy ** (zoneAcres/coveredAcres)` folds to the legacy whole-field
  multiplier at 100%, including headland normalization (`zone-commit.ts:104–111`).
- Field scalars written by the composition (`residueKgHa`, `weedSeedbank`,
  `phosphorusStratification`, `soil.ph`, `stoneLoad`) are consumed by live agronomy/yield/soil
  code (`agronomy.ts:1513`, `yield.ts:382`, `soil.ts:1255`) and are projected into
  `get_observation` field blocks (`observe-views.ts:3431` via `projectFieldBlocks`), so the effect
  is non-cosmetic and observable.

Four low-severity hardening/observability gaps remain (see `findings-and-fixes.md`). None blocks
the loop. **The suspected seam from the prompt — a completion stamping idempotency twice or
leaving coverage partially applied — was checked and is NOT present in this checkout.**

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Zone progress/done-acres are observable; committed-zone bit is visible via the verify tool; no per-zone composition preview. |
| 2 | Zone factor | [02-zone-factor.md](02-zone-factor.md) | `zoneFactor = legacy^fraction`, headland-normalized; live internally, no external/preview caller. |
| 3 | Completion | [03-completion.md](03-completion.md) | `applyZoneCompletion` folds one zone; C/D-E split; live caller double-calls the (idempotent) stamp. |
| 4 | Idempotency | [04-idempotency.md](04-idempotency.md) | Re-commit returns the identical state reference and a `null` event. |
| 5 | Partial coverage | [05-partial-coverage.md](05-partial-coverage.md) | Coverage must be fully applied before commit; refusal is a defensive `TypeError` unreachable from tools. |
| 6 | Composition | [06-composition.md](06-composition.md) | Product of per-zone factors equals the legacy whole-field factor; C-ops are not re-applied by the legacy path. |
| 7 | Spatial health | [07-spatial-health.md](07-spatial-health.md) | Per-zone field scalars + memo-only rollup bump; cache invalidation is correct but coarse. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | `ZONE_COMPLETE` effects and persisted commit bits give observable, non-cosmetic evidence. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

## Evidence labels

- **source-verified** = read in this checkout with a cited file/symbol and (where relevant) a live
  caller chain.
- **committed-artifact** = committed doc or test source read here (not executed).
- **runtime-probed** = not used; per operator constraint no tests, dispatcher probes or live model
  provider were run. Runtime behavior was inferred from static source/symbol evidence only.
- **historical** = the prior report in this folder, treated strictly as a lead. A
  "Resolved since prior audit" subsection in `findings-and-fixes.md` records re-verification.

## Scope

Agentic farming operations only. Farmer home life, succession, nutrient/market tech trees and
tests execution are out of scope, per the prompt's guardrails and the operator's hard constraints.
