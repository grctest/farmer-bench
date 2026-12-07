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
