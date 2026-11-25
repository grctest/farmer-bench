# Findings and fixes — cow farmer (v6)

Source-only audit; every finding was re-derived from current `src/`. No runtime result is claimed. Regression scenarios are proposed, not executed. A concurrent A1–A16 remediation stream was active; mapped actions are treated as pending unless already visible in current source.

## Severity-ranked table

| ID | Sev | Stage | Grounded finding (source-verified) | Exact current source | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | A-map |
|---|---|---|---|---|---|---|---|---|
| COW-01 | High | 1/5 | Paid `service_cooler` restores `capacityCPerTick` to `COOLER_DEFAULT_CAPACITY_C_PER_TICK = 1.5`, but passive tank gain at 35 °C exceeds 1.5 °C/tick; no tool installs the ~4.1 °C/tick the model needs to hold 3 °C. | `src/farmbench/tools/registry/animal-care.ts:1307-1340`; `src/farmbench/engine/dairy-operations.ts#TANK_TEMP_RECOVERY_PER_TICK_C`, `#COOLER_DEFAULT_CAPACITY_C_PER_TICK` (92,157) | Expose a higher-capacity cooler upgrade or scale service capacity to ambient; publish required capacity in `get_dairy_status` and the tool description. | At 35 °C, a serviced cooler holds 3 °C and dump share stays 0. | At 35 °C with default 1.5, dump share rises (current behavior) and the status names the upgrade tool. | A7 |
| COW-02 | High | 2/5 | `buyLivestock` never seeds `lactationDay`; only defaults are 0 or 305 (dry-off), so a dairy purchase cannot produce milk until a natural calving. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (1034); `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:169,768` | Add a `dairy_lactating` acquisition alias or `lactationDay` argument bounded to 0–305, with a priced premium and colostrum/care defaults. | Buy a lactating cow with `lactationDay=100`: milk accrues that day. | Buy an open cow: `lactationDay=0` and no milk before calving. | A7 |
| COW-03 | High | 7 | Partial processor delivery reduces `head` but spreads `...herd`, retaining full `valueCents` plus a receivable. | `src/farmbench/tools/registry/markets.ts:1133-1137` | Reuse a proportional value-removal helper and write down herd value with head. | Send 5 of 10 cull cows: remaining value halves. | Send all head: herd removed, no residual value. | A3 |
| COW-04 | Medium | 3/7 | `updateLivestock` reduces head on mortality but returns unchanged `valueCents`; zero-head herds retain book value. | `src/farmbench/engine/livestock.ts#updateLivestock` (291–303) | Write down value proportionally on head loss; force zero-head value to zero; add an invariant. | Head 10→5: value halves. | Head→0: value is zero. | A3 |
| COW-05 | High | 8 | No cattle-pure profitability reference exists, and committed whole-farm artifacts report a seed-1 loss; COW-01/02/03/04 distort margin. | `README.md`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Add a sanctioned dairy/beef driver and reference band; re-measure after integrity fixes; keep published flags verified against recomputed profit. | Cattle-only driver reaches terminal state with a disclosed margin. | Milk revenue inflated by warm-tank dump errors fails the reference check. | — |

## Concurrent plan caveat

A-map IDs are optional; re-check live source before closing any finding.
