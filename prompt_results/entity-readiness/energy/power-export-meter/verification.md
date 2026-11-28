# Verification — power export meter

## Method and labels

Source-only audit against current `src/` and `lat.md/`; no `bun test`, full check chain, live provider or dispatcher probe. Evidence classes: **source-verified** (direct reads), **committed-artifact** (dated CHANGELOG), **runtime-probed** (none), **historical** (prior packs, non-authoritative). Source arithmetic can prove an impossibility, not a successful dispatcher path.

Persona: ruleset `standard`, horizon 365 days, existing solar/wind site with metered surplus; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Constants 8¢ export / 8¢ buy; only `solar`,`wind` technologies | `engine/power-system.ts:48,51`; `engine/diversified-enterprises.ts:77` | source-verified |
| 50% grid-export share; 40% contracted floor; metered kWh from settlement | `engine/diversified-enterprises.ts:105,280,795-818,882` | source-verified |
| `creditPowerExportMeter` adds integer kWh and increments credit sequence | `engine/power-system.ts:369-410` | source-verified |
| Quote from state meter at catalog-backed tariff, no caller price | `engine/power-system.ts:441-461`; `diversification.ts:253,317` | source-verified |
| Once-only settlement with `ALREADY_SETTLED`, `NO_POWER_EXPORT`, `GRID_DOWN`; ledger posts once | `engine/power-system.ts:464-585` | source-verified |
| Lien guard `SALE_REQUIRES_LIEN_RELEASE` before both settlement names | `tools/registry/diversification.ts:259-271,323-330` | source-verified |
| Outage/storm path changes `powerAvailable` and gates settlement | `engine/power-system.ts:155-164,167-196,232,293-318`; `tools/registry/operations.ts:979-986` | source-verified |
| `get_power_status` omits tariff/share/due day | `tools/registry/operations.ts:996-1045` | source-verified |
| Observation mislabels NAV delta | `engine/observe-views.ts:1064-1071` | source-verified |
| Prior remediation passes exist | `CHANGELOG.md:3-13` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day dispatcher run; no runtime success, terminal-state or seed-profitability claim.
- `extendedSystems.power.availabilityFactor` NAV bucket is treated as neutral with no producer (`engine/scoring.ts:913` uses `powerAvailable` only as a bounded factor); no export cash is credited from it.
- Economics are source-derived only: `metered kWh × 0.5 × 8¢`, not an observed season total.

## Scope guardrails

Audit stayed on the meter and its cash flow; energy sites, storms and the grid were touched only as upstream sources or gates. No field-conversion audit performed. No file outside the 8 assigned `prompt_results/entity-readiness/{energy,equipment}/...` folders was modified.
