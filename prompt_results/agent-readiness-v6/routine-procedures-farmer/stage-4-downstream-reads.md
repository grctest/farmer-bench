# Stage 4: Downstream reads — routine-procedures-farmer

## Stage verdict

Partially functional (High RP-01)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Welfare + observation reads | source-verified |
| Reachable | Procedure records present | source-verified |
| Executed | `husbandryProcedureScore` feeds `herdWelfare`/`procedureSaleMultiplier` | source-verified |
| Effective | Multiplier published but not settled (RP-01) | source-verified |
| Observable | `observe.ts:507` publishes multiplier | source-verified |
| Settled | No sale-outlet consumer | source-verified |
| Repeatable | Record cap bounds score | source-verified |

## Trace (source-verified)

`livestock-welfare.ts` imports `husbandryProcedureScore` and uses it in `herdWelfare` and `procedureSaleMultiplier`; `observe.ts:507` publishes the multiplier. Repo-wide search finds no other consumer; `livestock-sale-gate.ts` and processing pricing do not import it (RP-01).

## Positive path

A clean history would yield a bounded higher live-animal sale price at equal health.

## Negative / guard path

No sale outlet applies the multiplier today, so a clean history cannot change realized price (RP-01).

## Exact source symbols

- `engine/livestock-welfare.ts#procedureSaleMultiplier#herdWelfare`
- `engine/observe.ts:54,486,492,507`
- `engine/livestock-sale-gate.ts#livestockSaleGate`

## Stage finding

**RP-01 (High):** multiplier never settled.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
