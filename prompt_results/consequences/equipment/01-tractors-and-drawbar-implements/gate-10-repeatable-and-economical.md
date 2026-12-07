# Gate 10 — Repeatable and economical

## Trace tuple

| Field | Value |
|---|---|
| Evidence class | reasoned from source; **not re-probed** |
| Runtime | 365-day run not executed here. |
| Guard paths | Bounded hazards and caps (`machinery-system.ts:441-448`, `1674-1705`); once-keyed settlements; cash-insufficient deferral for service (`machinery-system.ts:2658-2680`) and spill cleanup (`2055-2072`). |

## Assessment

Not verifiable at runtime in this pass. Source shows guards fail safely:
insufficient cash defers service and spill cleanup with a notice instead of
partially posting. The second-cycle question (does a second season terminate
without harness faults) cannot be answered without running the harness, which
the brief forbids.

Separate economic observation: service-driven full condition restore
(FB-EQ01-01) plus automatic lay-up charges (FB-EQ01-03) are the two material
support-cost levers I could verify in source.
