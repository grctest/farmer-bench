# Stage 07 — Failure modes and recovery — biogas digester

Gate classification: **Partial (guard specificity good except two harness-fault codes)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: insufficient herd → `SCALE_NOT_MET` + buy_livestock | `diversified-enterprises.ts:884-896` |
| source-verified: insufficient cash → `INSUFFICIENT_FUNDS` | `diversified-enterprises.ts:912-923` |
| source-verified: duplicate build → `ALREADY_BUILT`; duplicate settlement → `ALREADY_SETTLED` | `diversified-enterprises.ts:908-911,984-986` |
| source-verified: caller-forged payment ignored (no amount arg) | `diversification.ts:254-267,279-280` |
| source-verified: blocked application → unregistered codes | `diversified-enterprises.ts:1079-1107` (F-05) |
| source-verified: power gate → `PRECONDITION_FAILED` with generator hints | `diversified-enterprises.ts:897-907` |

## Full implementation trace

Public tool/actions: `build_digester`, `settle_biogas_revenue`, `apply_digestate`, `get_enterprise_status`, `buy_livestock`, `refuel_generator`/`buy_automation` as enabling tools.
Schema/registration: one entry per name; registered codes present except `NO_DIGESTATE_INPUT`/`ALREADY_APPLIED`; dispatcher classifies unknown result codes as `HARNESS_ERROR` (`dispatcher.ts:1430-1440`).
Availability: M/A/E mutations available regardless of herd/cash; rejection returned from handler with data, not hidden by `availableToolsForState`.
Handler → engine mutation: all failure paths return the original state; no ledger, lot or field mutation. Success paths are traced in stages 02–04.
Engine mutation: blocked digestate application checks energy-site field, already-applied stamp and positive lot before consuming anything; no partial consumption on rejection.
Scheduler/Night: no Night retries; an agent must re-issue the tool on a later day or after buying livestock/settling revenue.
Observation/alert: enabling tool strings are returned in rejection `data`; status itself does not disclose the gate (F-09).
Ledger/NAV/settlement: rejected calls post nothing; duplicate settlement posts nothing; cash is never minted from a forged amount.
Invariants: hub runs after ticks; digester records unchecked (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

Five of the enumerated guard paths are specific and non-destructive. The digestate guard codes are unregistered, so a legitimate blocked application is reported as a harness fault (F-05), which is a material recovery defect.
