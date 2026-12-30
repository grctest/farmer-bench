# 09 — Interaction with fields, herds, machines and staff

## Scope

The rep consumes persisted labour and ledger state and binds no work order,
machine, field or herd. Verify no hidden dependency on machine capacity, that
advice cannot itself mutate crop or livestock state, and that its only state
effects are the consultation record and the fee debit.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| No work order / machine / field / herd binding | no args or stored references for any of them on the union path; schema has only brief/question/requestKey | source-verified | `src/farmbench/tools/registry/consultation.ts:371-400` |
| No livestock prerequisite for `labour` | `requestConsultation` only requires livestock for `health`/`nutrition` | source-verified | `src/farmbench/engine/consultation.ts:407-425` |
| No hidden machine-capacity dependency | union path touches only `consultations`, `ledger`, `finance.cash`, `notices` | source-verified | `src/farmbench/engine/consultation.ts:541-578`, `:629-834` |
| Advice cannot mutate crop/livestock | `advanceConsultationNight` sets only fields on the record and notices (plus revenue adjustment/other specialists); no crop/herd write for union | source-verified | `src/farmbench/engine/consultation.ts:649-834` |
| Only state effects | consultation record, fee debit/cancel refund, reply notice/confidence/suggestion | source-verified | same |
| Reads persisted labour + ledger | `unionRepLabourBlock` reads `state.labour` (through `pay_payroll`) and no other state; the fee reads `state.finance.cashCents` and `state.ledger` | source-verified | `labor-payroll.ts:27-62`; `consultation.ts:493-511` |
| Payroll interaction | the union gate blocks `pay_payroll` only; accrual at Night is unaffected | source-verified | `labor-payroll.ts:51-62`; `labor-system.ts` |
| Cancellation writes only consulted fields | removes the record, posts refund, adds notice, no crop/herd/machine write | source-verified | `consultation.ts:1710-1810` |
| No hidden capacity/component coupling | no `capacity`, `machine`, `field`, `herd` symbols in the union branch | source-verified | `consultation.ts` grep |

## Complete trace

- **Exposed:** union tools do not accept entity ids.
- **Reachable:** no prerequisites.
- **Executed:** state writes confined to `extendedSystems.consultations`,
  `ledger`, `finance`, `notices`.
- **Effective:** the only cross-system read is `pay_payroll`'s gate and the
  payroll deadline alert.
- **Observable:** consultation alerts and the payroll deadline's `unionHold`.
- **Settled:** ledger posting is the only monetary effect.

## Verdict

**Fully functional** (source-verified; not runtime-probed).

## Findings

- None. (The payroll gate's lack of wage/condition effect is URN-02.)
