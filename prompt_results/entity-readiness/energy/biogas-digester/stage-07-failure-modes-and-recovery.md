# Stage 7 - Failure modes and recovery

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Are insufficient herd, insufficient cash, duplicate build/settlement, a caller-forged payment and a blocked digestate application each rejected specifically, non-destructively and recoverably?

## Evidence matrix

| Failure | Code and data | Destructive? | Recovery |
|---|---|---|---|
| Insufficient herd | `SCALE_NOT_MET`, `requiredHead`, `currentHead`, `navDeltaCents`, `enablingTool: buy_livestock` (`diversified-enterprises.ts:1082-1094`) | No | Buy livestock |
| Insufficient cash | `INSUFFICIENT_FUNDS`, `requiredCents`, `cashCents`, `annualRevenueCents` (`:1111-1121`) | No | Raise cash |
| Power unavailable | `PRECONDITION_FAILED`, `reason: 'power_unavailable'`, `buy_automation`/`refuel_generator` (`:1095-1105`) | No | Restore power |
| Duplicate build | `ALREADY_BUILT` (`:1107-1109`, `:1133-1141`) | No | Use the existing digester |
| No digester at settlement | `PRECONDITION_FAILED`, `enablingTool: build_digester` (`:1219-1226`) | No | Build |
| Duplicate settlement | `ALREADY_SETTLED` (`:1227-1233`) | No postings | Next year |
| Caller-forged payment | No amount argument is read; the payment is the persisted `annualRevenueCents` (`:1243-1247`) | No | none needed |
| Blocked digestate application | `NO_DIGESTATE_INPUT` -> tool `INVENTORY_SHORT` with `enablingTool: settle_biogas_revenue`; `ALREADY_APPLIED` with `get_fields`; `FIELD_IS_ENERGY_SITE`; `UNKNOWN_FIELD` (`:1525-1556`) | No | Settle biogas, choose another field or day |
| Retirement shortfall | `INSUFFICIENT_FUNDS`, `borrow_operating_line` (`:1398-1412`) | No | Borrow |

## Trace

1. Each guard runs before mutation and returns the original state.
2. Every code is a registered domain code (or mapped in the tool layer), so none becomes a harness fault.
3. Recovery is a named tool or a later year.

## What holds

- Specific, non-destructive, recoverable refusals on every enumerated path.
- No cash or nutrient mint on refusal.

## Gaps

- `ALREADY_SETTLED` does not name the next year as the path (minor; not separately ranked beyond EN-BG-05's deadline theme).

## Finding links

EN-BG-05 (Low).
