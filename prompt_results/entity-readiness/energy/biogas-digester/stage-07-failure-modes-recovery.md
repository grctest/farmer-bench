# Stage 07 — Failure modes and recovery — biogas digester

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: insufficient herd → `SCALE_NOT_MET` + `buy_livestock` | `engine/diversified-enterprises.ts:913-923` |
| source-verified: insufficient cash → `INSUFFICIENT_FUNDS` with required/cash data | `engine/diversified-enterprises.ts:941-950` |
| source-verified: duplicate build → `ALREADY_BUILT`; duplicate settlement → `ALREADY_SETTLED` | `engine/diversified-enterprises.ts:937-938,1012-1014` |
| source-verified: forged payment impossible (handler accepts only state, clock) | `engine/diversified-enterprises.ts:999-1002`; `tools/registry/diversification.ts:394` |
| source-verified: blocked digestate → `NO_DIGESTATE_INPUT`/`ALREADY_APPLIED`/`UNKNOWN_FIELD`/`FIELD_IS_ENERGY_SITE` | `engine/diversified-enterprises.ts:1104-1135` |

## Full implementation trace

**Public tool/action.** `build_digester`, `settle_biogas_revenue`, `apply_digestate` (`tools/registry/diversification.ts`).

**Registration/availability.** Each handler validates before mutating; failures return the incoming `state` unchanged.

**Handler → engine mutation.** All rejection branches precede `postLedgerEntry` and inventory/field mutation. Power-unavailable build returns `PRECONDITION_FAILED` with `buy_automation` / `refuel_generator` enabling tools (`:925-935`). Digestate rejections name `build_digester`, `settle_biogas_revenue` or `get_fields`.

**Scheduler/Night.** No asynchronous failure path; state is unchanged on rejection, so a retry after satisfying the gate works.

**Persisted state/invariants.** No partial postings; integer cash and inventory preserved.

**Observation/alert.** Codes are specific and non-destructive; enabling tools are disclosed in result data.

**Ledger/NAV/settlement.** No cash or NAV moves on rejection.

## Conclusion

Guard paths fail safely and are recoverable. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
