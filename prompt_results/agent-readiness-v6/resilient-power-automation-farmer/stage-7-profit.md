# Stage 7: Profit — resilient-power automation farmer

## Stage verdict

Not verifiable (source-only); technical support strong.

## Scope

Automation capital, service, fuel, protected yield, avoided shrink, cash and NAV across repeated outages and a no-backup control.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No profit tool; terminal scoring only | source-verified |
| Dispatcher validation | No persona run executed | source-verified |
| Engine mutation | Fuel cash debits each outage night; capital and service post once | source-verified |
| Scheduler / Night caller | `automation.ts:638`, `scheduler/index.ts:1858`, `market-system.ts:388` | source-verified |
| Persisted state / invariants | `assertStateInvariants`, `assertInfrastructureState`, integer fuel to 0.01 L | source-verified |
| Ledger / NAV / scoring | `scoring.ts#automationCapitalCents`, `#sensorCapitalCents`, `#assembleNav`, `#scoreFarmRun` | source-verified |

## Positive path (source-derived, not probed)

Backup avoids automation downtime and shrink; capital and fuel are scored, so the uptime strategy has a measurable cost/benefit mechanism.

## Negative / guard path (source-derived)

The no-backup control loses protected work and pays shrink; M-39-1 can make a nominally fuelled generator useless, weakening the control contrast.

## Exact source citations

- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#assembleNav`
- `docs/reference/scripted-year-baseline.json` — **committed-artifact**, scripted driver only

## Evidence labels

**source-verified** and **committed-artifact**; no **runtime-probed** result. Economics **not verifiable**.

## Stage-specific findings

- **E-39-1 (economic, not verifiable):** no seed/ruleset/opening scenario was executed; persona profitability and uptime value remain unmeasured.
