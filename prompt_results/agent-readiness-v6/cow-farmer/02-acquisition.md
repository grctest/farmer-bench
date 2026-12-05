# Stage 2 — Acquisition (cow)

**Gate verdict: Partial.** Caps, minimums, cash, facility, and starter reserves are enforced in source; caller-chosen lactation stage is mispriced (COW-V6-05) and `daysBred` at purchase is a dead forecast-only arg.

| Trace element | Evidence (exact symbol) | Class |
|---|---|---|
| Public tool/schema | `buy_livestock` (`livestock.ts:97-108`, generated fallback schema); handler `buyLivestock` (`registry-livestock-sales.ts:1704`) | source-verified |
| Species / caps / minimums | `dairy_cow` cap 40 / min 6 @200,000¢; `beef_cow_calf` cap 40 / min 6 @150,000¢; `feedlot` cap 60 @120,000¢ (`HERD_CAPACITY_CAPS:1526`, `HERD_MIN_CAPACITY_CAPS:1543`, `animals.json:42-76,114-131`); facility design capacity checked before mutation (`:1920-1951`); housing structure headroom layered after species cap (`:1790-1808`) | source-verified |
| Merge semantics | Same-species purchases merge into the first herd (`:2025-2066`) — one dairy herd, one beef herd; a second "group" is not separable. Retired-herd health stamps migrate to replacements (`:2139-2157`) | source-verified |
| Starter reserves / cash | 3-day feed+water at nominal value, balanced ledger debit `livestock`+`inventory` / credit `cash` (`:2004-2021`); `INSUFFICIENT_FUNDS` itemised before mutation | source-verified |
| Purchase age/weight | Caller age/bred args ignored (`:1816-1823`); feedlot placed at 380 kg (`FEEDLOT_PURCHASE_WEIGHT_KG`, `livestock-growth.ts:45`) with derived age; `avgWeightKg` stamped only for feedlot (`:2102-2104`) — dairy/beef herds start **unweighed** (default cull weights apply downstream) | source-verified |
| Lactation stage (caller input) | `purchaseLactationDay` (`dairy-operations.ts:304-318`): `lactating:true` + caller `lactationDay` clamped to [0,305] seeds `herd.lactationDay` at the **same flat 200,000¢/head** — peak-lactation cows cost no more than open replacements (COW-V6-05) | source-verified |
| `daysBred` at purchase | Accepted if finite ≥0, but `bred` is hardcoded `false` (`:1864-1865`); effect is only a `forecastOnly` scheduled parturition row (`:2193-2216`) that never calves (real authority is `breeding.daysBred` at Night). Misleading dead arg (part of COW-V6-05) | source-verified |
| Forage/pasture/housing setup | `manage_forage schedule/test/budget/status` (forage work-order tool, `registry-work-order-forage.ts:38`); `manage_pasture assign/status` (`field-work.ts:1405`); forage Night pass `advanceForageNight` in `runNightDomainPasses` (`labor-system.ts:833`); lab test 4,500¢ resolves seeded RFV after 3-day turnaround (`lat.md/livestock-systems.md:217`) | source-verified |
| Dairy bootstrap | `dairyBootstrapPath` (`dairy-operations.ts:71`) is a **dead helper — no live caller** — and its step 5 names unregistered tool `collect_products` (COW-V6-07, Low). The real bootstrap is buy herd → buy_machine parlor (28 d, 9,000,000¢) + bulk_tank (14 d, 2,200,000¢, `equipment.json:945-999`) → `mix_tmr` → `manage_livestock collect` | source-verified |

**Cash reality (source arithmetic):** opening cash at standard difficulty is 10,000,000¢ (`run-config.ts:166-170`); buying the parlor+tank at catalog ($112k) exceeds it — leasing (200,000¢/mo parlor, 50,000¢/mo tank, `equipment.json`) or the robotic-milker automation path is required. The guide (`livestock.ts:66-76`) discloses prerequisites but not this capital wall.
