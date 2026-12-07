# Stage 1 — Identity, service ID and discovery

**Gate verdict: Fully functional** (source-verified), with stale premise documentation (INS-6).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Named adjuster person absent | Fail as stated | `INSURANCE_ADJUSTER_SERVICE.namedAdjuster` names "Dale Ringwald" (`insurance-engine.ts:66-89`), surfaced by `get_insurance_status` (`tools/registry/observe.ts:1254`). |
| Adjuster is a bookable provider | No (by design) | It is a descriptor with `standingNeutral: true`; no tool is named after it. |
| Behavior code-driven in insurance engine | Pass | `insurance-engine.ts` owns clocks, readiness, appeal, denial. |
| Crop tools once | Pass | `insuranceToolEntries`: enroll, report, prevented, appeal (`tools/registry/insurance.ts:112-902`). |
| Non-crop tools once | Pass | get/enroll/renew/claim (`insurance.ts:903-1374`). |
| Status tool once | Pass | `get_insurance_status` in observe (`observe.ts:1186-1269`). |
| Provider-visible | Pass | `insuranceToolEntries` registered at `tools/registry.ts:170`; `providerVisibleTools`/`exportToolSchemas` (`registry.ts:778,844`). |
| Alias / shadow registration | None found | Distinct tool names; no duplicate entries. |

## Trace

- **Tool / schema:** eight insurance tools plus `get_insurance_status`.
- **Registration / availability:** `phase: M/A/E` for the mutating tools; `*`
  for status and `get_non_crop_insurance` (`insurance.ts:119,337,599,756,909,1032,1150,1192`).
- **Handler:** inline `invoke` closures in `insuranceToolEntries`.
- **Engine mutation:** `insurance-engine.ts` helpers plus ledger in handlers.
- **Scheduler / Night:** `finance/insurance-night.ts`.
- **Persisted state / invariants:** `state.insurance.policies`,
  `state.programsState`, notices; `invariants-insurance.ts`.
- **Observation / alert:** `get_insurance_status` returns the adjuster
  descriptor, deadlines, holds and claim counts (`observe.ts:1194-1269`).
- **Ledger / NAV:** `postLedgerEntry` in claim paths.
- **Source symbols:** `insuranceToolEntries`, `INSURANCE_ADJUSTER_SERVICE`,
  `get_insurance_status`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

The prompt's premise "there is no named adjuster person" is no longer true.
The named adjuster is a discovery descriptor, not a provider identity, and is
explicitly standing-neutral. Recorded as INS-6 (doc drift), not as a defect in
the service.
