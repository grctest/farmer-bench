# Stage 7 — Profit

**Question:** do ticket-driven costs and crop effects flow into harvest lots, sale gates, ledger and dual-basis NAV, and can the persona run a second cycle and a year boundary without breaking?

**Outcome: Not verifiable.** No fixed-seed 365-day dispatcher run was executed. The accounting paths below are source-verified on the unzoned settlement path; the default (zoned) path currently drops the chemical debit and the ticket terms, so persona profitability cannot be asserted either way.

## Trace

| Link | Symbol | Detail |
|---|---|---|
| Chemical cost | `crop-operations.ts#applySprayWorkOrderCore` (L960-1000) | consumes inventory lots, debits `crop_protection`, credits `inventory` (+ `accounts_payable` for shortfall, ±`cash` for standing delta) |
| Ticket multiplier | `sprayTicketDriftMultiplier` (L1269-1272) | drives complaint probability, not cost |
| Stop-breach rebook | `priceSprayStopBreach` (L1281) + ledger block (L1320-1360) | manual 3,000 c debit to `crop_protection` (once-keyed notice, but ledger post is not once-keyed — replay would re-post) |
| Crop state | field `herbicideCarryover`, `sprayDamage`, `weedSeedbank`, `sprayApplications`, `sprayRateByProduct`, `rei`, `plantBackUntil*` | reads in `applySprayWorkOrderCore` (L1130-1240) |
| Agronomy | `agronomy.ts:1680,2277` → `sprayEfficacyForField` | efficacy drives pest/weed pressure and yield |
| Harvest lots | `harvest_field` → harvest completion (`crop-completion-harvest.ts`) | lot quantity/quality/residue from stand |
| Sale gates | `sell_spot` (`markets-tool-sell-spot.ts:447`) and `settle_elevator` (`logistics.ts:1631`) both call `lotSettlementGuard` (`settlement-guard.ts`) | hold/quarantine/lien/consent gate; `sell_spot` rejections carry in data |
| Ledger | `ledger.ts#postLedgerEntry` (L150), `accountBalanceCents` (L418), `assertLedgerBalanced` | double-entry; rejects unbalanced |
| NAV (dual basis) | `scoring.ts#scoreFarmRun` (L1408), `environmentalQualityBreakdown` (L596) | holding vs forced-liquidation; standing overlay 400 c/point |
| Invariants | `invariants.ts#assertStateInvariants` (L256), `invariants-extra.ts#assertSprayerHygieneState` (L2105) | run each tick and on read; year boundary unaffected |
| Terminal settlement | `season/attempt.ts#terminalSettlementPosting` | forced-liquidation basis only |

## Complete vs blank / breached vs stopped (source-only)

| Scenario | Cost | Crop effect | Persisted truth |
|---|---|---|---|
| Complete ticket, no breach (unzoned) | chemical cost only | same efficacy as blank (ticket does not change efficacy) | complaint probability ×0.5 |
| Blank ticket, no breach (unzoned) | chemical cost only | same efficacy | complaint probability ×1.5 |
| Complete ticket, breach (unzoned) | chemical cost + 3,000 c rebook | `sprayDamage` etc. as normal | complaint roll (`spray_drift` violation + Night `spray_stop_breach`) |
| Stopped pass (strict) | no chemistry consumed, order paused | none | `STOP_RULE_BREACHED`, resumable |
| Any ticket on zoned opening (default) | **no `crop_protection` debit** (inventory decremented by `consumeSpray`) | zone-level seedbank/damage via `applySprayToZones`; setup/scouting ignored | no complaint, no stop-breach (ST-01) |

## Evidence matrix

| Claim | Class | Anchor |
|---|---|---|
| Inventory + ledger debit only on the unzoned completion path | source-verified | `applySprayWorkOrderCore` L960-1040; `consumeSpray` L2155-2189 has no ledger call |
| Holding and forced NAV both derive from ledger + state | source-verified | `scoreFarmRun` L1408-1480 |
| Standing from a drift complaint changes NAV at 400 c/point | source-verified | `scoring.ts:441,678` |
| Sale outlets share the same lot guard | source-verified | `lotSettlementGuard` call sites `markets-tool-sell-spot.ts:447`, `logistics.ts:1631` |
| No 365-day run was executed; no seed profitability claim | source-verified (absence of evidence) | no probe artifact in this folder |
| Chemical expense is missing on the default path | source-verified / source-derived | `applyZoneDECommit` spray branch has no `postLedgerEntry` |
| Stop-breach ledger post is not once-keyed (replay could double-debit) | source-verified | `crop-operations.ts:1320-1360` guards the notice only |

## Verdict detail

- **Technical support for the profit loop**: partial — costs, gates and NAV wiring exist on one path; the default path silently avoids the chemical expense and all ticket consequences.
- **Economic viability**: **not verifiable** without a fixed-seed 365-day run. Neither generic reference profitability nor another persona's seed result establishes this persona's outcome.
- **Repeatability and durability**: state mutations are persisted and invariant-checked; a second spray cycle on the same field is blocked by `DUPLICATE_SPRAY` if it uses the same product/day, otherwise allowed. Year boundary resets the seasonal `sprayRateYearIndex` and `plantBackUntil*` handling is unit-tested. No runtime evidence.
