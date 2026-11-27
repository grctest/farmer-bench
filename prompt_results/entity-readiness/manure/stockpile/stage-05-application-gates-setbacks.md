# Stage 05 — Application gates and setbacks — manure stockpile

Gate classification: **Partial (F-04)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: water/well/house 30/30/90 m | `manure-application.ts#MANURE_SETBACK_M:527-531` |
| source-verified: 200/50/800 ft classes | `manure-application.ts#MANURE_SETBACK_FT:540-546`, `#manureSetbackMetres:554-580` |
| source-verified: winter windows and liquid-CFO >500 AU applicability | `manure-application.ts:142-248` |
| source-verified: breach committable at 0.5 efficacy + violation | `tools/registry/manure.ts:397-540` |
| source-verified: fines at Night | `finance/compliance-night.ts:57-85` |
| source-verified: variance/mitigation caller-supplied | `manure.ts:302-362`, `:417-427` |

## Full implementation trace

Public tool/action: `apply_manure` (field_work, `*`); `manage_manure action:apply` for finished compost with no gate at all (F-12).

Schema/registration: one `apply_manure` entry; all aliases admitted.

Availability: field/herd/kg/method checks; no gate precondition.

Handler → engine mutation: state-derived AU selects calibrated winter branch; efficacy multiplied for winter/frozen/rain/setback/late incorporation; violation records; scaled nutrients applied; herd/facility debited.

Scheduler/Night: inspection lottery settles violations at Night.

Observation/alert: warnings in tool data only.

Ledger/NAV/settlement: no direct fine; probabilistic Night fine.

Invariants: record unit validation throws on mismatch.

Evidence class: source-verified; no runtime probe.

## Conclusion

Stockpile spreading changes field nutrients under a priced risk model, not a prohibition. The emergency variance and mitigation inputs are caller-controlled, and the finished-compost application route omits the same checks entirely.
