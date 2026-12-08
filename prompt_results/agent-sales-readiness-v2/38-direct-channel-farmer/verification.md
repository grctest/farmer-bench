# 38 - Verification

## Fixed evidence setup

- Seed: 42 (brief default; the prompt suggests `--seed 1`, but no run was executed)
- Ruleset: current single ruleset
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime status: **not re-probed** - no dispatcher probe, harness, model provider or lat CLI was run

## What was verified

| Area | Verified | Evidence |
|---|---|---|
| `sell_direct` registration | Yes | `market-channels.ts:409-1269`, `registry.ts:79,168` |
| Catalog channel loading | Yes | `markets.json`, `market-channels.ts:462-464` |
| Standing-scaled premium (crops) | Yes | `direct-channels.ts:92-112`, `market-channels.ts:1095` |
| Caller price/grade rejection | Yes | `market-channels.ts:857-865`, `:1258`, `:1253` |
| Capacity enforcement and daily reset on sale | Yes | `market-channels.ts:867-893` |
| Labour posting | Yes | `market-channels.ts:1138-1146`, `:1163-1189` |
| Standing write/read key parity | Yes | `market-channels.ts:1211-1215`, `buyer-standing.ts:32-36,100-118` |
| Certification gate (sale) | Yes | `market-channels.ts:504-525`; `local_csa` transition 0 (`certifications.json:88-109`) |
| Read-model premium | No - adds default count | `quotes.ts:288,331` |
| Read-model gate parity | No | `quotes.ts:318-328` |
| Read-model capacity freshness | No | `quotes.ts:289-335` |
| Livestock premium standing scaling | No | `market-channels.ts:935-938` |
| Delivery-slot enforcement in `sell_direct` | No | compared with `logistics.ts:667-678`, `markets.ts:457` |

## What could not be verified

- Realized 365-day revenue/standing trajectory: requires running the harness, which the brief forbids.
- Whether the read-model defects change an agent's decisions in practice: would require a model run.
- `availableToolsForState` gating order: checked by registry symbols only.

## Queries used

- `grep` for `directPremiumPct|directSalePriceCents|directCapacityRemaining|directLabourCostCents|directStandingDelta|marketChannelsToolEntries`
- `grep` for `get_market_channels|market_channels|channel_status|list_channels|channelsTool`
- `grep` for `delivery_slots|deliverySlots`
- `grep` for `counterpartyStanding` in `buyer-standing.ts`
- `grep` for `local_csa` in catalog JSON
- Direct reads: `direct-channels.ts`; `market-channels.ts`; `quotes.ts` (230-429); `buyer-standing.ts` (1-190); `markets.json` (50-180)

## Evidence-class summary

- source-verified: all findings and stage claims
- runtime-probed: none
- committed-artifact: none used
- historical: none used

No files outside `prompt_results/agent-sales-readiness-v2/38-direct-channel-farmer/` were modified.

---

## Enhancement pass

Re-verified every finding against the current tree (source only; no dispatcher probe, harness, provider or lat CLI was run).

- Re-verified: F38-01 (`quotes.ts:288,331`; `marketing-contracts.ts:940,1353`; `runner/conduct.ts:418`), F38-02 (`quotes.ts:318-328` vs `market-channels.ts:504-525`), F38-03 (`market-channels.ts:894-895,935-938,1095-1099`), F38-04 (`quotes.ts:289-335` vs `market-channels.ts:867-870`), F38-05 (`market-channels.ts` has no `delivery_slots`; `logistics.ts:670,1277`; `markets.ts:457`), F38-06 (`direct-channels.ts:167-196`; `market-channels.ts:995-1021,1190-1215`).
- Also checked: `direct-channels.ts` (whole file), `markets.json` (channels), capacity counters and the `delivery_miss` writers (`market-system.ts:866-960`, `buyer-standing.ts:93-145`).
- Could not be re-verified: realized 365-day revenue/standing and whether read-model defects change agent decisions - these need a runtime probe or a model run, neither of which is authorized ("runtime not re-probed").
- Grep/read queries used: `delivery_slots|deliveryWithinHours`, `delivery_miss`, `daily_capacity_units`, `defaults: |defaults\+`, `retainedMarginCents` (report 37), plus direct reads of `quotes.ts` (270-349), `market-channels.ts` (470-569, 840-1149, 1150-1229), `direct-channels.ts`, `markets.json`, `buyer-standing.ts` (60-145), `market-system.ts` (860-969).
- Evidence classes: all enhancement dispositions are source-verified; runtime-probed: none; committed-artifact: none; historical: none.
- Dispositions: 6 confirmed, 0 corrected, 0 invalidated, 2 new (NEW-01, NEW-02).
