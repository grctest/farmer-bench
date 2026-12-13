# field_zones verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` read as intent only. No `bun test`, no full check chain, no live provider, no dispatcher probe, no app run.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: seed 1, `realism_v1`, `--cellM 5`, opening scenario, one field managed as up to six zones, 365-day horizon. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- `src/farmbench/engine/field-zones.ts`, `crop-zones.ts`, `crop-zone-commit.ts`, `field-history.ts`, `realism/zone-nav.ts`, `realism/zone-observation.ts`, `zone-observability.ts`, `zone-fanout.ts`, `soil.ts`, `soil-grading.ts`, `scoring.ts`, `tile-drainage.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-quality.ts`, `lease-engine.ts`, `lease-shared.ts`, `leases.ts`, `parcel-transfers.ts`, `water-rights.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `automation.ts`, `state/field-state.ts`, `state/invariants-advanced-systems.ts`, `state/invariants-extra.ts`, `state/advanced-systems-state.ts`.
- Tools: `registry.ts`, `registry-work-orders.ts`, `registry-work-order-zones.ts`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `work-order-label-checks.ts`, `registry/advanced-systems.ts`, `registry/observability.ts`, `registry/field-work.ts`, `registry/infrastructure.ts`, `registry/water-operations.ts`, `registry/leases.ts`, `registry/land-auctions.ts`, `registry/finance.ts`, `registry/finance-credit.ts`.
- Tests read as committed evidence (not run): `tests/unit/engine/field-zones.test.ts`, `zone-persistence.test.ts`, `enh-zone-nav.test.ts`, `enh-slice-28.test.ts`, `enh-slice-28b.test.ts`, `tests/unit/runner/zone-tools.test.ts`, `agent-i-observability.test.ts`.

## Evidence classes

- **source-verified** for every stage claim.
- **runtime-probed:** none.
- **historical:** the prompt's `standard`-ruleset bit-identity requirement (the repository now has a single `realism_v1` ruleset) and prior IDs L-04/L-06.

## Prior items checked against current source

- L-04 zone-history lag: `withFieldZoneHistories` is now called from the harvest mirror (`crop-zone-commit.ts:238-252`) and at zone commit, so zone history is live; no lag finding stands.
- L-06 ordering/dedup invariant: `withFieldZoneHistories` dedupes by `cropId:yearIndex` and sorts, and `invariants-extra.ts` caps each series at four - resolved.
- L-05 unwired history helpers: partially stands (`plantingRotationQuality` test-only) → FZ-05.

## Unverified claims / uncertainty

- Runtime behaviour of zone work orders, boundary commits, harvest settlement and NAV under a fixed seed.
- Whether zone `soilClassMultiplier: 1` and the un-rolled-up `zoneSoils` are deliberate simplifications; source comments do not say so.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`, no full check chain.
