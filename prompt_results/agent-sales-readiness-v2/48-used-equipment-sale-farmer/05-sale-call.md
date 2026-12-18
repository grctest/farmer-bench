# Stage 5 — Sale call: `sell_machine` / `sellMachine` through the dispatcher

## Design intent

`lat.md/machinery-labor.md#Acquisition and auctions` names `sellMachine` as the ownership mover; `lat.md/design-decisions.md#Gameability resistance` says engine prices are state-derived and caller economics fail closed; `lat.md/marketing-channels.md` documents the shared rule that caller-supplied prices cannot override settlement.

## Exposure and reachability

- Registered: `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, entry `sell_machine`, order 45, domain `machinery`, phase `M/A/E`, description promises the engine quote net of 3% commission and transport and that caller price labels are ignored/echoed.
- No `available(state)` predicate and no prerequisite domain: it is exposed whenever the machinery domain exists (the opening farm always has machines).
- Provider-visible path: `src/farmbench/tools/registry.ts#availableToolsForState` → `providerVisibleTools` hides only placeholders; `sell_machine` is not a placeholder.
- Dispatcher path: `src/farmbench/runner/dispatcher.ts#invokeTool` → `invokeToolCore` → `ToolDefinition.invoke`. The fixed-seed probe called it through `invokeTool` and received `code: OK, status: ok`, so the route is live, not just registered.
- Dry-run: `machinery` is one of `DRY_RUN_DOMAINS` (`lat.md/tool-domains.md#Dry run`), so the handler is wrapped by `withDryRun`/`invokeDryRun` (`src/farmbench/tools/dry-run.ts`), giving an isolated preview.

## Quote authority and caller-price handling

`IGNORED_SELL_MACHINE_PRICE_KEYS` (machinery.ts:619–631) covers `priceCents`, `price_cents`, `price`, `rateBps`, `rate_bps`, `rate`, `newPriceCents`, `usedPriceCents`, `relistFeeCents`, `repairQuoteCents`. The probe sold with `priceCents: 999_999_999`:

```
proceedsCents: 785250   (identical to the un-forged engine quote 825000 − 24750 − 15000)
ignoredArgs: ["priceCents"]
```

So the engine quote is authoritative and the caller price is ignored and echoed. It is not a hard rejection, but the ignored-argument policy (`lat.md/tool-domains.md#Schema fallbacks#Ignored argument policy`) permits an echo contract, and the handler satisfies it.

## Gates that do work

| Gate | Behaviour | Source |
| --- | --- | --- |
| Unknown machine | `UNKNOWN_MACHINE` | machinery.ts 1475–1477 |
| Leased machine | `LEASED_MACHINE` (but see M3) | 1478–1488 |
| Lien pledge | `SALE_REQUIRES_LIEN_RELEASE` (but see M2) | 1489–1503 |
| Bound machine | `MACHINE_IN_USE` with order ids | 1504–1519 |
| Open auction listing | closed after sale via `closeMachineAuctionListings` | 1584 |
| Phase | only `M/A/E`; Night refuses mutations | registry entry, dispatcher phase gate (`lat.md/simulation.md#Phase clock`) |

The sale result is evidence-rich: `grossCents`, `commissionCents`, `transportCents`, `proceedsCents`, `bookValueCents`, `fullConditionValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents`, `lossCents`, `ignoredArgs`.

## What is broken or missing for an AI agent

1. **Undelivered machines can be sold (High, H2).** The handler never calls `machineDelivered` (machinery.ts:710). A machine bought on order is appended to the fleet immediately with `availableYearIndex/Day` (buy path 1229–1237, appended at 1268–1270), and `cancel_machine_order` exists precisely to reverse an undelivered order (it checks delivery at 1339). Probe: `subsoiler` bought on day 1 with `delivered: false` and `availableDay: 8` was sold on day 1 for 639,750¢. With financing (`financed: true`, 1128–1144) the term loan is untouched by the sale, so the debt survives the asset.
2. **Lien refusal names the wrong next tool (Medium, M2).** `lienSaleGuard` returns the correct next step through `lienSaleDecision` (`src/farmbench/engine/lender.ts` 856–871): `pay_off_lien` until a payoff exists, then `release_lien`. `sell_machine` discards it and hardcodes `enablingTool: 'release_lien'` (machinery.ts:1500). The auction entries do the same (machinery-auction.ts ~199–205, 456–469). An agent that follows the hint before paying off the lien is stuck.
3. **Leased-machine refusal names a tool that cannot help (Medium, M3).** `LEASED_MACHINE` says `enablingTool: 'terminate_lease'` (machinery.ts:1485; auction 441). `terminate_lease` (`src/farmbench/tools/registry/leases.ts` 2028+) only operates on `state.leases.agreements` (land leases) and returns `UNKNOWN_LEASE` for a machine lease id. Machine leases end at `leaseExpiryDay` through the Night lease pass (`machinery-system.ts` 1623–1629, `finance/obligations-night.ts` 557); there is no public early-return tool.
4. **No minimum-proceeds guard.** `auctionSettlement` floors net at 0 (`machinery.ts:2106–2125`), so a low-value machine can be sold for zero cash while destroying its full NAV mark. The result does show `proceedsCents: 0`, but nothing warns before the call.

## How to fix

- Refuse undelivered machines: `if (!machineDelivered(machine, year, day)) return MACHINE_NOT_DELIVERED with enablingTool: 'cancel_machine_order'`; if financed, point at `cancel_machine_order` (which reverses the loan).
- Use the guard's own `enablingTool` in the lien refusal (`lien.enablingTool ?? 'release_lien'`) in every machinery outlet.
- Replace the `LEASED_MACHINE` hint with the actual machine-lease lifecycle: expose a `return_leased_machine` action (or a `get_machinery_status` hint stating the expiry day) instead of the land-lease tool.
- Add a pre-sale warning/refusal when `auctionSettlement(gross).netCents === 0` or when net is below a published floor.
