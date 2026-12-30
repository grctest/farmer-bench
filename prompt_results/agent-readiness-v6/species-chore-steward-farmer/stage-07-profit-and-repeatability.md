# Stage 7 — Profit and repeatability

**Verdict: Not verifiable (source-verified arithmetic only; no runtime probe).**

## What is established from source

| Question | Finding | Evidence |
|---|---|---|
| Does a second cycle / year boundary work? | `choreOrdinal(yearIndex, day) = yearIndex*365 + day` (`species-husbandry.ts:130-133`) and every stamp stores `yearIndex` + `day`, so intervals, missed notices and the 30-day guardian window carry across the day-365 → year-2 rollover without resetting. `EGG-CHORE-<herd>-<year>-<day>` (`:423`) prevents cross-year lot id collisions. | source-verified |
| Do duplicate same-day calls fail safely? | `collect_eggs`: day-level `lastEggCollect` guard (`:355-361`) plus the lot-exists check (`:424`). Every chore: same-phase guard (`:300-308`). `mortality_pickup`: day-level guard (`:310-317`). Rejections return the unchanged state and post no cash. | source-verified |
| Do guard paths fail safely? | `INSUFFICIENT_FUNDS` before any posting (`:318-320`); `WRONG_SPECIES` before any mutation (`:296-298`); `WITHDRAWAL_BLOCKED` before the egg draw (`:375-387`); `walk_guardian_dogs` refuses a 0-head herd (`:470-476`); `repair_yard` requires confined housing or a structure (`:499-510`). | source-verified |
| Is every sale head authoritative? | Chore-minted eggs sell through `sellLivestockProduct`, which reads lot grade/traceability/food-safety state and never a caller price (`registry-livestock-sales.ts:529-541`, `:743-790`). A contaminated chore lot is refused by the shared gate. | source-verified |
| Is any effect a money mint? | No cash mint found. Every chore debits `labor` and credits `cash`; egg value is bounded by contested `EGG_CENTS_PER_DOZEN`; NAV is haircut for unsound lots (`scoring.ts:799-823`). | source-verified |
| Is there a ledger inconsistency? | Yes — the chore-minted egg lot has no `inventory`/`livestock_sales` posting (SC-06). Cash is unaffected, but the ledger's `inventory` account and the `livestock_sales` income line are wrong after the lot is sold. | source-verified |
| Is the loop blocked? | Blocked at the opening state for `collect_eggs` (no laying batch on `H-001`, SC-09), at `mortality_pickup` for every herd (paid no-op, SC-01), and at the contaminated-lot cure (SC-02). | source-verified |

## Source arithmetic (illustrative, **not** a runtime result)

Opening flock: `H-001` layer, 60 head, `daily_product_units_per_head = 0.85` (`catalog/data/animals/animals.json`), `EGG_CENTS_PER_DOZEN = 320` (`automation-effects.ts:75-78`), `collect_eggs` cap `floor(layingHead * 0.08)` dozen per call (`species-husbandry.ts:397-400`).

| Item | Per day | Per 365 days |
|---|---|---|
| Eggs produced (60 × 0.85) | 51 eggs ≈ 4.25 dozen | 1,551 dozen |
| `collect_eggs` draws (cap 4 dozen/call) | 4 dozen = 1,280 c | 1,460 dozen = 467,200 c |
| `collect_eggs` fee (700) | 700 c | 255,500 c |
| `check_brooder` fee (900 / 7 d) | ≈128.6 c | 46,800 c |
| `manage_litter` fee (1,400 / 14 d) | 100 c | 36,400 c |
| Chore subtotal | ≈928.6 c | 338,700 c |
| Feed (60 × 0.11 kg × 38 c/kg, `L-002` opening lot) | ≈250.8 c | ≈91,542 c |
| **Egg revenue minus chores minus feed** | **≈ +100.6 c** | **≈ +36,958 c** |

Two structural notes on that arithmetic, both source-verified:

- The **same eggs are collected for free** by `manage_livestock action=collect` (`registry-livestock.ts:1200-1810`): it mints the same graded/traceable lot, clears floor-egg state (`:1887`) and posts the same inventory/revenue entry, with no 700 c chore fee. The paid `collect_eggs` chore is therefore economically dominated unless the direct-chore phase cap or operator gate binds. A steward that wanted profit from egg collection would not pay the chore fee.
- The `check_brooder` and `manage_litter` fees buy health and litter hygiene, which are real, but the flock opens at `daysSinceBirth: 126` so the brooder penalty path is inactive for the whole first season; only litter decay matters.

This arithmetic is a source-only estimate on the canonical opening farm and ignores mortality, disease, water, welfare and the `H-001` production fallback interactions. It does not establish persona profitability. **No fixed-seed 365-day run was executed.**

## Repeatability gaps

1. **Chore intervals are not enforceable**, so a "chore-perfect" strategy can be optimised by spamming the cheapest health-positive chore in each phase (SC-03). That undermines both the steward persona's premise and any economic comparison.
2. **The contaminated-lot cure is unreachable** (SC-02): a steward who lapses on egg collection for 3+ days produces a lot that cannot be sold and cannot be disposed through the advertised tool.
3. **`mortality_pickup` is a paid no-op** (SC-01), so every dead-stock event leaves the disposal clock compounding and costs an extra 1,200 c if the agent follows the due alert.
4. **No ledger entry for the minted egg lot** (SC-06) means repeated seasons accumulate an inventory-account deficit and an understated `livestock_sales` line.
5. **The opening flock's egg chore is rejected** until the agent also runs `manage_poultry action=register` (SC-09) — an undocumented second registration for a persona defined by chore discipline.

## Stage verdict

**Technical support: Partially functional** — the repeatable shape (interval arithmetic, year rollover, duplicate guards, safe refusals, ledger settlement) exists, but three defects break repeatability: the paid no-op pickup, the un-curable contaminated lot and the missing inventory ledger posting.

**Economic result: Not established.** No fixed-seed 365-day dispatcher run was executed. Source arithmetic puts the paid-chore egg loop at a very thin positive before shocks, and shows the free `manage_livestock action=collect` path collects the same eggs at no fee, so the paid-chore edge as written cannot be assumed profitable.
