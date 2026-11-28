# Verification — CRP

## Frame

Seed **7**, ruleset `standard`, default opening (held program-eligible parcel, no enrollment), horizon 365 days / 1460 ticks. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings, symbol citations |
| committed-artifact | `lat.md/information-programs.md`, README, CHANGELOG (context only) |
| runtime-probed | None |
| historical | Prompt's "no CRP payment / no production caller" claims — used only for now-fixed list |

## Source symbols read

`tools/registry/programs.ts#apply_grant:266-290`, `tools/registry/leases.ts#enroll_crp:1614-1727` / `#unenroll_crp:1733`, `CRP_PAYMENT_CENTS_PER_ACRE:69`, `engine/programs.ts` (`crpEnrollmentEffects:513`, `programStackingConflict`, constants), `engine/finance/transfers-night.ts#crpRentalNight:285-414`, `engine/calibrated-finance.ts#crpAnnualPaymentCents:366-392`, `CRP_PAYMENT_DAY:372`, `tools/registry/observe.ts#get_programs:1217-1315`, `engine/scoring.ts`, `engine/state/invariants-*.ts`.

## Gap re-verification summary

| Prompt-claimed gap | Current source | Disposition |
|---|---|---|
| `crpEnrollmentEffects` no caller | live at `leases.ts:1719` | **resolved** |
| No CRP payment at Night | calibrated once-yearly sweep live | **resolved** |
| `apply_grant crp` unsupported | intentional routing to `enroll_crp` | verified, not a defect |
| Enrollment quote matches settlement | provisional 15,000¢/acre vs calibrated | **open CR-01** |
| FSA acreage/deadline gates | absent on CRP path | **open CR-02** |
| Payment timing disclosed | FSA deadlines only | **open CR-03** |

No source, test, config, `lat.md`, prompt or reference artifact was modified.
