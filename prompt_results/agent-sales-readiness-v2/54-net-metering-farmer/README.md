# The net metering farmer — agentic readiness audit (v2)

**Verdict: mechanics ready, prompt premise stale.** A live export path (`sell_power_export` / `settle_power_export` -> `settlePowerExport`) posts cash at an engine tariff; electricity is buy-only and outage/fuel costs are real. Findings: hard-coded tariff bypasses the catalog row, an uncalled surplus helper, proxy-only season evidence.

## Scope and method
## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

Read root README.md and all non-test lat.md/ docs (no plans/, deferred/, lat.md/tests/**, lat.md/.cache/**), then traced every stage and named section-4 symbol to definition and all callers in src/farmbench/. Stale prompt premises are recorded, not repeated as defects.

- `POWER_EXPORT_CENTS_PER_KWH = 8` and `POWER_BUY_CENTS_PER_KWH = 8` at `src/farmbench/engine/power-system.ts:48-51`; the `electricity` catalog row is 12c/kWh.

## Document index
| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Power state, outage flags and export credit quote observable. |
| 2. Power availability | [stage-2-power-availability.md](stage-2-power-availability.md) | `powerAvailable` gates automation, security, herd work, scoring and export. |
| 3. Outage handling | [stage-3-outage-handling.md](stage-3-outage-handling.md) | Outage persists and fuel is debited nightly to utilities/cash. |
| 4. Purchased input | [stage-4-purchased-input.md](stage-4-purchased-input.md) | `electricity` is buy-only with no sale counterpart. |
| 5. Energy cost | [stage-5-energy-cost.md](stage-5-energy-cost.md) | Pumping energy is a real utilities/cash debit. |
| 6. Export path | [stage-6-export-path.md](stage-6-export-path.md) | Two export tools settle metered kWh; absence claim is stale. |
| 7. Caller price | [stage-7-caller-price.md](stage-7-caller-price.md) | Caller price/tariff/kWh ignored; tariff is a hard-coded fallback. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed lens is an injected proxy; no probe run. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked with exact file/symbol fixes. |

## Top findings
- F-01 (Medium): live export tariff bypasses the catalog electricity price.
- F-02 (Medium): `creditStandalonePowerSurplus` has no posting caller.
- F-03 (Medium): committed lens evidence is an injected proxy.
- F-04 (Low): no fixed-seed probe was runnable.
