# Findings and fixes — irrigation water rights farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F27-01 — High — `settleVariableIrrigation` computes each zone `zoneMm = appliedMm * zoneAcres / totalAcres

**Finding (source-verified).** `settleVariableIrrigation` computes each zone `zoneMm = appliedMm * zoneAcres / totalAcres` and `effectiveMm = zoneMm * factor`. For two equal neutral-factor zones, the acreage-weighted effective depth is half the ordered millimetres, while `applyIrrigateCompletion` charges rights (`volumeMl`) and pumping energy from the full `appliedMm`. Adding management zones silently under-waters the crop relative to the paid amount, and the weighted result is not the mean factor.

**Fix.** Apply the full ordered depth to every zone (`zoneMm = appliedMm`) and use factors only to scale effective mm; keep water/energy charges on `appliedMm` and assert the acreage-weighted effective depth equals `appliedMm * weightedFactor * deliveryFactor`.

**Positive regression scenario (proposed).** Order 10 mm on a two-zone field with neutral factors and assert each zone receives 10 mm effective depth and ET/yield reflection.

**Negative regression scenario (proposed).** Order 10 mm on a zoned versus unzoned field and assert identical effective depth when all factors are 1.0.

## Resolved since the prior audit

No previously-open finding was fully closed in this remediation window; partial improvements are noted on the still-open findings above.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/water-rights.ts#boundedFieldSetback`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`. Changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/variable-irrigation.ts`, `src/farmbench/tools/registry/water-operations.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
