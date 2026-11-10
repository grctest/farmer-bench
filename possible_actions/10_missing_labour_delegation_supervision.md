# 10_missing — Gap audit: labour delegation & supervision

Companion to `10_labour_delegation_supervision.md`. Same method and verdict
scale as `01_missing_soil_tillage_field_prep.md`.

Headline: the dispatcher has **no vague path** — `start_work_order` /
`activate_work_order` require explicit field/machine/operator IDs, so the
agent itself performs per-field enumeration. Instruction quality is scored at
the runner boundary (evidence-only).

All other gaps from this audit are integrated (`assign_task` with chore kinds
and 1.5× vague-instruction cost, tick-level labour reserve, `verify_field`
dig/coverage/loss checks, `pay_bonus` with retention effects, reliability /
no-show / late-arrival / grading mechanics, CDL/exemption gates, contractor
spec bookings with 25% cancel terms, instruction audit records, capacity
snapshot with reserve held back, onboarding ramp with error-rate effects —
see CHANGELOG Unreleased). Only the items below remain open.

## Partially supported

- **Chemical ticket thin.** Spray creation requires product + rate + inventory,
  but the ticket has no map/buffer/stop-rule/rate-card/read-back fields. The
  instruction is precise enough to execute, too thin to audit.
- **Hiring market.** $50 hire cost with wage-band enforcement and 10-head cap
  (`engine/labor.ts`); no 12–16-candidate pool or +25–40% crunch
  surcharge found in the tool path. Timing hires for the crunch is
  unrewarded.
- **Payroll/admin.** `payrollDepositCents` / `retentionOfferCents` computed
  (`engine/labour-management.ts`, `engine/labor-system.ts`),
  tax prepay/file tools exist (`tools/registry/finance.ts`); no
  deposit/eligibility/comp-filing enforcement found.
- **Hazardous-work quits.** Flow only through injury + morale; no workers'-
  comp mechanic surfaced.
