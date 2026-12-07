# Solar array — verification

## Method

Source-first audit of the current tree. I started from the four public tool surfaces (`convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`, `get_enterprise_status`/`get_power_status`) and followed registry → schema/availability → handler → engine mutation → Night/scoring → observation → ledger/NAV → invariants. Every symbol cited by the prompt was located by direct read; none was assumed present. `lat.md/` was used as design intent and the source as truth.

## Sources read

- `src/farmbench/engine/diversified-enterprises.ts` (full)
- `src/farmbench/engine/power-system.ts` (full)
- `src/farmbench/tools/registry/diversification.ts` (full)
- `src/farmbench/tools/registry/operations.ts` (`get_power_status`)
- `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/dry-run.ts`
- `src/farmbench/runner/dispatcher.ts` (validation, invariants, idempotency)
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/engine/observe-views.ts` (energy/export slices, `solarMjToday`)
- `src/farmbench/engine/scoring.ts` (NAV buckets, obligations, detailed NAV)
- `src/farmbench/engine/state/invariants-extra.ts` (diversified/leverage)
- `src/farmbench/engine/weather.ts`, `src/farmbench/engine/calibrated-weather.ts`
- `src/farmbench/engine/finance/structure-wear-night.ts`, `src/farmbench/engine/events.ts` (structure damage)
- `src/farmbench/engine/profit-opportunities.ts`, `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/tools/tool-codes.ts`, `src/farmbench/tools/input-schema-fallbacks.json`
- `src/farmbench/engine/lender.ts` (lien guard)
- `lat.md/enterprise-economics.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/environmental-systems.md`
- Committed tests read as artifacts: `tests/energy-settlement.test.ts`, `tests/unit/energy-fixes-export.test.ts`, `tests/unit/energy-fixes-weather.test.ts`, `tests/unit/engine/diversified-enterprises.test.ts`.

## Evidence classes used

- **source-verified** for all findings and stage verdicts.
- **committed-artifact** for the existence and content of tests (not their current pass/fail).
- **historical** only where a prompt note refers to a prior audit item (SO-01/SO-02/SO-03, EN-R1/EN-R2).

No **runtime-probed** claim is made.

## Prior-audit items checked

| Item | Prompt status | Current-source status |
|---|---|---|
| SO-01 decommission discharge | Resolved | Consistent: `retire_enterprise` energy branch discharges `accounts_payable` once and clears `energyUse` (source-verified). No resale proceeds, see EN-SOL-09. |
| SO-02 NAV uses structure write-down, not capacity factor | Remains Low | Still true (source-verified): NAV lines 584-590 use `structureNavBasisCents`/`structureWriteDownCents`. |
| SO-03 stale symbol paths | Remains Low | Prompt paths were re-verified against the current tree; all named symbols exist in `diversified-enterprises.ts`/`power-system.ts`. |
| EN-R1/EN-R2 exposed once | Source-verified | Confirmed: one entry each; unique-name assertion in `registry.ts` (lines 643-652). |

## Claims not verified

- Actual seeded 365-day revenue, NAV trajectory and terminal state. Not run.
- Whether `assertStateInvariants` accepts every intermediate state in a real play-through. Not run.
- The exact season solar total for any seed. Only the formula is verified.

## Runtime probes not performed

None. No `bun test`, no full check chain, no live model provider, no dispatcher probe (no operator authorisation). All runtime behaviour is marked **not re-probed**.

## Prompt-drift notes

- The prompt calls `ENERGY_CONTRACTED_FLOOR_SHARE` a private constant; it is exported (`diversified-enterprises.ts` line 108) and also published in tool data. Low drift, not a capability gap.
- The prompt says the power-continuity NAV bucket is "documented as neutral with no producer". Current source has an opt-in producer (`derivePowerAvailabilityFactor`, `applyPowerAvailabilityBucket`, gated by `runConfig.enablePowerAvailabilityBucket`) read by `computeNav` (lines 474-479). With the flag off it is neutral; I did not credit it in any NAV figure.
