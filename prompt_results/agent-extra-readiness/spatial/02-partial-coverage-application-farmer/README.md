# Partial-coverage application farmer — agent-readiness audit (re-run)

**Lens:** half-field applications burn locally, spread pests and respect buffers.
**Persona:** an AI agent playing a fixed-seed (`--seed 1`) 365-day season through the public
tool surface, treating half a field at double the per-acre rate and checking that only the
worked half gains nutrients/burns, that setbacks still block deposits, and that drift and
hail shift the outcome. No live model provider was invoked.

**Verdict: READY-WITH-GAPS.** The deposit helpers are live from work-order completion and
apply only to target zones; over-spray burn is local and pest pressure does spill between
zones. However, the published rate cap for a partial pass is a no-op on the live path,
`setback` enforcement is advisory (a published buffer helper has no caller), the raster
coverage mask is not carried into the deposit kernels, and zone spray settlement ignores
wind/drift that the whole-field path uses.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Zone acreage/strip geometry and spray buffers are visible; a per-cell worked mask and blocked-buffer count are not. |
| 2 | Coverage truth | [02-coverage-truth.md](02-coverage-truth.md) | A half-field pass marks only worked cells, but the mask is only cross-checked — it never reaches the appliers. |
| 3 | Local nutrient deposit | [03-local-nutrient-deposit.md](03-local-nutrient-deposit.md) | Only target zones gain N/P/K, but `coverageCappedRate` is always `1`/absent on live paths, so a 2× half-field pass is not capped. |
| 4 | Manure and buffers | [04-manure-and-buffers.md](04-manure-and-buffers.md) | Manure is zone-local and efficacy is cut on breach, but setbacks are never refused and `bufferMaskBlocked` is test-only. |
| 5 | Spray damage and pests | [05-spray-damage-and-pests.md](05-spray-damage-and-pests.md) | Over-rate burn stays local and rolls up; pest spillover is additive and uses a hard-coded wind alignment. |
| 6 | Weather coupling | [06-weather-coupling.md](06-weather-coupling.md) | Whole-field spray uses live wind/drift and per-cell weather/hail are live in the grid tick, but zone spray settlement never receives wind. |
| 7 | Live callers | [07-live-callers.md](07-live-callers.md) | Four deposit helpers and the pest kernel have live caller chains; several sibling helpers are published with no caller. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Idempotent zone commits and application logs settle through the four-phase clock; per-zone nutrient truth is not agent-observable. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes.

## Findings snapshot

- **High: 2** — partial-pass rate cap is a no-op in production; setbacks are advisory and
  `bufferMaskBlocked` has no live caller.
- **Medium: 2** — the raster coverage mask is discarded at the application boundary; zone
  spray settlement ignores wind/drift.
- **Low: 4** — pest spillover does not debit the source; a family of published helpers has
  no live caller; per-zone nutrient/burn truth is not observable; unknown manure species
  throws a harness-classified `TypeError`.

## Evidence labels

- **source-verified** — read directly in this checkout (`src/farmbench/**`, `lat.md/**`, root `README.md`).
- **committed-artifact** — a committed doc/test/e2e spec used only as a historical lead, not as proof.
- **not-runtime-probed** — no `--seed 1` dispatcher probe or test command was executed in this audit (operator forbids tests); all findings cite file/symbol pairs and their live-caller chains.

## Resolved since prior audit

No prior finding was resolved. Re-verification against current source found
`bufferMaskBlocked` still has no production caller, `applyManureToZones` still records rather
than refuses a setback breach, the cell mask is still reduced to `targetZoneIds` plus a
`workedFraction` that is `1`/absent at commit, and no buffer overlay or painted-pass tool
exists in `src/`. See the "Resolved since prior audit" subsection of
[findings-and-fixes.md](findings-and-fixes.md).
