# Zone commits

Scope: proportional zone completion (`zoneFactor`, `applyProportionalFieldEffect`), coverage exactness, and commit-bit idempotency.

## Reachable and verified

- `zoneFactor(legacyFactor, fraction) = legacyFactor ** fraction` (`src/farmbench/engine/scheduler/zone-commit.ts:43-46`). Probe: `legacy=0.5`, fractions `[0.25,0.25,0.5]` compose to `0.5` exactly (within `1e-12`), confirming the "commit every zone composes to the legacy whole-field multiplier" contract.
- `applyProportionalFieldEffect` exists at `zone-commit.ts:94-180` and implements the C-owned till/mulch/roll/weed proportional effects plus final-zone-only `stone_pick`/`bale_straw`. It is **not exported** — it is only reachable through `applyZoneCompletion` (`:65`) for C-owned operations listed in `ZONE_COMMITTABLE_OPS` (`:25`).
- `applyZoneCompletion` applies the effect, emits `ZONE_COMPLETE`, and returns `{committed:true}` for an uncommitted zone. Probe (synthetic 2-zone till order, Z1 complete): `committed=true, event={code:"ZONE_COMPLETE"}, zoneProgress={Z1:100,Z2:50}`.
- Idempotency is real **when the commit bit is stamped on the order**: passing a `commitZone`-stamped order to `applyZoneCompletion` twice yields `committed=false` both times and `r2.state === r1.state` (probe4). The commit bit is stamped by the scheduler caller (`scheduler/index.ts:401-408` calls `applyZoneCompletion` then `commitZone(committed, zoneId)`), not by `applyZoneCompletion` itself — `zone-commit.ts:89` only does `void commitZone`. The prose in `zone-commit.ts:61-63` ("stamps the idempotent bit") is therefore slightly inaccurate.
- Coverage progress is acres-exact: `advanceWorkOrder` computes `progressPct = doneAcres/order.acres*100` (`work-orders.ts:869`) and `assertCoverageInvariants` (`:971`) enforces `doneAcres ∈ [0, acres]`, `progressPct` equality, and sorted/non-overlapping runs. Probe: all three cellM paths produced `doneAcres=30, pct=75, zoneProgress={Z1:100,Z2:50}` and passed the invariant check.
- `newlyCompletedZones` (`:920`) drives commits in zone order; D/E-gated ops are committed through `applyZoneDECommit` at `scheduler/index.ts:421`.

## Not reachable / caveats

- With the canonical opening's single zone, the proportional composition is trivial (fraction 1). Multi-zone composition was exercised only at the engine level with a synthetic order.
- The mask-vs-`workedFraction` cross-check described in the `work-orders.ts:834-838` comment is computed but discarded: `const impliedAcres = workedFraction(mask) * order.acres; void impliedAcres;` (`:850-851`). It does not fail closed if the mask and acres math disagree. **Needs runtime confirmation** of any resulting drift; classified Low.

## Classification

**Guarded.** The composition math and coverage invariants hold; the two caveats are accuracy/dead-check issues, not physics breaks.

## Sources

- Design: `lat.md/scheduler#Coverage encoding and zone commits`, `lat.md/scheduler#Coverage and zones`, `lat.md/engine-support#Zone commits and spatial health`.
- Code: `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor`, `#applyZoneCompletion`, `#applyProportionalFieldEffect` (private, `:94`), `#ZONE_COMMITTABLE_OPS`; `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#assertCoverageInvariants`, `#commitZone`, `#isZoneComplete`, `#newlyCompletedZones`; `src/farmbench/engine/scheduler/index.ts#runScheduler`.

## Probe evidence

`probe3` zoneFactor composition, mask/fallback advance and invariant checks; `probe4` correct commit-bit idempotency.
