# Stage 7 — Profit and repeatability (conservation-lease farmer)

## Stage verdict

**Not verifiable.** Enrollment, duty compliance and clean termination are mechanically repeatable within a year; cash and NAV recognize the payment once, but no fixed-seed persona profit comparison was run.

## Scope

Complete enrollment, duty compliance and a clean termination or expiry within 365 days; verify cash and NAV recognize the payment once; distinguish technical support from economic viability.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | All four tools M/A/E or `*` | source-verified |
| Provider schema / aliases | As stages 1–5 | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` | source-verified |
| Engine mutation | Enroll posts payment; honour duty stamps; terminate/expiry release field | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/events.ts#createEventSystem:647` nightly sweep | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState` via `assertStateInvariants` | source-verified |
| Observation | Alerts and status as stage 1 | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeDetailedNav:486,551-573` keeps landEnterprise line out of total; published reference seed 1 unprofitable | source-verified / committed-artifact (baseline only) |

## Positive path

A repeatable season enrolls, honours the duty before its due day, either terminates early with the 20% clawback or lets the term expire, and re-enrolls the next year; each payment posts once to cash and no duplicate receivable enters NAV.

## Negative / guard path

A missed duty claws back up to the capped share once per year; insufficient cash blocks early exit; the single opening field prevents holding two enterprise kinds simultaneously (CL-78-5). No execution proves persona-level profit.

## Citations

`src/farmbench/engine/land-enterprises.ts#advanceLandEnterpriseNight`, `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise`, `src/farmbench/engine/scoring.ts#computeDetailedNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `docs/reference/scripted-year-baseline.json`.

## Evidence labels

Code claims source-verified; the published baseline is a committed-artifact and is not evidence for this persona. No runtime probe was run.

## Stage findings

- CL-78-4 — Medium — no persona-specific fixed-seed payment-versus-foregone-crop evidence; add a paired lifecycle comparison with a profitable-seed check.
- CL-78-5 — Low — a single opening field limits simultaneous easement and hunting-lease holdings; add a two-field scenario-library entry without changing the canonical opening.
