# Stage 4 — Header and rocks (combine-settings farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`configure_machine`/`headerId` enforce catalog crop scope, power/capability and switch time; mismatches are priced only when explicitly acknowledged; rock traps, stone load, damage ledger and downtime are source-supported (V32-03 fixed).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `configure_machine` (M/A/E) / harvest `headerId` | `machinery-configure.ts:31`; `registry-work-order-harvest.ts:219-252` | source-verified |
| Mismatch outcome | `harvest.ts#headerMismatchOutcome:347`; `machine-capability.ts:710` | source-verified |
| Rock ingestion | `harvest.ts#rockIngestionOutcome:410` | source-verified |

## Complete trace

- **Public tool/action & schema:** `configure_machine` M/A/E; harvest order accepts `headerId` and `mismatchOverride`.
- **Registration & availability:** `machinery-configure.ts`/`field-work.ts`; gated by header ownership/crop scope.
- **Handler:** incompatible header rejected with `IMPLEMENT_INCOMPATIBLE` unless explicit override; rejection data no longer displays a projected-loss field (V32-03 fixed).
- **Engine mutation:** acknowledged mismatch posts priced loss/dockage; rock ingestion posts stone load, damage and downtime.
- **Scheduler/Night caller:** `machine-capability.ts` revalidates at activation.
- **Persisted state/invariants:** machine damage/downtime persist; unique work-order IDs.
- **Observation/alert:** mismatch detail and enabling tool `configure_machine`.
- **Ledger/NAV settlement:** damage/repair costs reach cash; sale dockage applied once.
- **Exact source symbols:** `harvest.ts#headerMismatchOutcome/#rockIngestionOutcome`, `machinery-configure.ts#configureMachineToolEntry`, `machine-capability.ts`.

**No finding.** Prior misleading-field gap is fixed; mismatch is an explicit priced decision.
