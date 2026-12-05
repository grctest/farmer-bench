# 51.3 Capital timing — partially functional (Critical-adjacent basis defect)

| Tool | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Gate |
|---|---|---|---|---|---|---|---|---|---|
| `buy_machine` `M/A/E` | machinery group | purchase handler + `buyMachine` (`equipment-acquisition.ts:53-80`) | cash gate, machine appended, basis recorded **by machineId** | `postTaxDepreciationNight` reconstructs (below) | `tax_basis:<machineId>` funds | purchase price/used/delivered | `Equipment purchase <equipment.id>` posting (`machinery.ts:1238-1252`) | `tools/registry/machinery.ts:1235-1255` | Executed ✓ |
| `order_input` | inputs group | input handler | inventory+prepaid seam for inputs | input spend feeds measured income via ledger expenses | inventory | lot | purchase posting | `inputs.ts` group | Executed ✓ |
| `buy_land`/`sell_land` | leases `:708,963` | parcel handlers | parcel + `recordPurchaseBasis(landBasisKey)` (`leases.ts:858`) / sale posting | land gains (stage 05) | `land_basis:<parcel>` funds | gain response | land sale posting | `leases.ts:858,1085` | ✓ |
| `sell_machine`/`sell_structure` | machinery `:1445` / structures `:137` | disposal handlers | asset removed, proceeds posted (`Equipment sale `/`Structure sale ` memos) | `applyPendingAssetSaleGains` (`tax.ts:1054`) next Night | asset removal | net proceeds | cash+income legs | `structures.ts:137+` | ✓ |

**F-TAX-02 (High, source-verified arithmetic): equipment basis double-counts.**
1. Buy: `buyMachine` records `tax_basis:<machineId> = cost` (`equipment-acquisition.ts:65-79`, machineId distinct from equipmentId, `machinery.ts:1151-1152`).
2. Night: `recordPurchaseBasesFromLedger` (`tax.ts:458-492`) parses memo `Equipment purchase <equipment.id>` and records **both** keys `[assetId=equipment.id, ...machineIds matching]` at full cost (`:485-489`).
3. `recordedPurchaseBasisCents:70-79` sums *all* `tax_basis:` funds entries → one purchase contributes 2×cost (3 entries for two units of same equipment: equipment key overwritten once + 2 machine keys). §179 expensing, depreciation, `validateTaxElection` support ceilings and all readouts inherit the inflation. Structures branch (`:461-475`) records only structure id (single key) — no double count there; land uses separate key namespace summed? `recordedPurchaseBasisCents` filters `tax_basis:` prefix — `landBasisKey` is `land_basis:` (check `tax.ts:855-862` prefix differs) so land excluded from eligible spend ✓.

Rejected purchase residue: cash/insufficient gates run before `applyEffects` posting/`buyMachine` in handler read (`machinery.ts:1150+` flow) — no basis on rejection found ✓ (basis writes are post-posting appends).

Gate: Exposed ✓ Reachable ✓ Executed ✓ Effective ✗ (basis inflated, F-TAX-02) Observable ~ Settled ✓ (cash/asset) Repeatable ✓.
