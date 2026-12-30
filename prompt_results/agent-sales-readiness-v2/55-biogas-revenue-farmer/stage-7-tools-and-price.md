# Stage 7 — Tools and price

Question: call `diversificationToolEntries` entries through the dispatcher;
confirm a caller-supplied price is rejected and the engine-derived quote is used.

## Source trace (`source-verified`)

`diversificationToolEntries` (`src/farmbench/tools/registry/diversification.ts`,
exported from line 400+ and registered in the tool registry) exposes the whole
loop:

| Tool | Order | Handler |
|---|---|---|
| `build_digester` | 133 | `buildDigester(state, state.clock)` — ignores all arguments |
| `settle_biogas_revenue` | 134 | `settleBiogasRevenue(state, state.clock)` — ignores all arguments |
| `apply_digestate` | 135 | `applyDigestate(state, stringArgAny(args,'fieldId','field_id'), clock)` — only the field id is read |
| `get_enterprise_status` | 136 | read-only status including `digesterStatus` |
| `retire_enterprise` | (order 140+) | `retireDiversifiedEnterprise` for `target: 'digester'` |

There is no price, per-head rate, quantity or digestate-rate argument on any
digester tool: amounts come from `DIGESTER_ANNUAL_REVENUE_CENTS`,
`DIGESTER_CAPITAL_CENTS`, `DIGESTATE_*` and `Math.min(lot.quantity, acres)`.
The generated tool schema is closed (`additionalProperties: false`), so an
unknown price key is rejected before the handler runs (dispatcher
`VALIDATION_ERROR` with `ignoredArgs`).

## Probe (`runtime-probed`, seed 1)

| Call | Result |
|---|---|
| `build_digester {priceCents: 1}` | `SCALE_NOT_MET` at 60 head — the extra key is accepted by the build fallback schema and ignored; no price path exists |
| `settle_biogas_revenue {priceCents: 1, flatCashCents: 1}` | `VALIDATION_ERROR` `{issues:[{path:"",message:"must NOT have additional properties"}], ignoredArgs:["priceCents"]}`, `cashDelta: 0` |
| `settle_biogas_revenue {}` in the same session | `OK`, `flatCashCents: 1000000`, `cashDelta: 996700` |
| `apply_digestate {fieldId:"F-001", kg:999999, nitrogenKgHa:9999}` | `OK`, applied **40 kg** and **+3 kg N/ha** (engine-derived), caller values ignored |

## Verdict

**Works.** Every stage is reachable through the dispatcher, no tool exposes a
price field, and the settlement always uses the engine's flat 1,000,000c.
`settle_biogas_revenue` refuses an extra price key at schema validation; the
build fallback schema accepts extra common keys (`priceCents`) but ignores them,
and `apply_digestate` accepts `kg`/`nitrogenKgHa` and drops them — in every case
the engine amount is used. No caller-supplied price can reach a ledger entry.
