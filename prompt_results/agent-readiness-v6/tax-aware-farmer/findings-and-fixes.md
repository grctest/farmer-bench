# 51 findings-and-fixes (severity-ranked)

## F-TAX-02 — High — equipment purchase basis recorded twice; sold assets never leave basis
Evidence: buy records `tax_basis:<machineId>` (`equipment-acquisition.ts:65-79`); Night `recordPurchaseBasesFromLedger` (`tax.ts:485-489`) records equipmentId **and** machineId at full cost from `Equipment purchase <equipment.id>` memo (`machinery.ts:1238`); `recordedPurchaseBasisCents` sums all keys (`tax.ts:70-79`). No disposal decrement found (`sellMachine equipment-acquisition.ts:83-104` touches machinery/cash only).
Fix: in `tax.ts#recordPurchaseBasesFromLedger` record exactly one key per posting — the machineId resolved from the posting's machine (match by purchase sequence/posting id), and skip if `tax_basis:<machineId>` already equals cost (buy-time already did). Remove/ignore the `equipment.id` key. In disposal paths (`applyPendingAssetSaleGains` or sell handlers) delete/decrement `tax_basis:<machineId>` on sale so eligible spend falls.
Regression positive: buy one 1,000,000c machine, advance one Night → `recordedPurchaseBasisCents` = 1,000,000 (not 2,000,000); sell it, advance Night → basis drops by its cost. Negative: ledger-only reconstruction (basis deleted) still recovers exactly 1×cost once.
(Note: IDs ordered by severity; F-TAX-02 is the top defect despite numbering from audit sequence.)

## F-TAX-01 — High — election mutation exists but cannot choose expense-vs-depreciate (prompt note narrowed)
Evidence: `set_tax_election` (`finance-tax.ts:144`) → `applyTaxElection` (`tax.ts:243-315`) persists only assetClass marker; `taxElectionState` always expenses to §179 cap (`:128,143`); caller `expensingLimitCents/assetCostCents` validated then `ignoredArgs` (`:202-205,253-260`, filing `finance-tax.ts:391`).
Fix: extend `applyTaxElection` input with `expensingCents` (0..cap, safe-integer) persisted in the election marker/funds (e.g. `tax_election:<y>:<class>:<expensingCents>` — update `recordedTaxElectionAssetClass:108-120` parser and add `recordedTaxElectionExpensingCents`), consumed by `taxElectionState` instead of unconditional cap; keep caller cost assertions ignored.
Regression positive: elect class=machinery, expensing=0 → filing expensingCents=0, depreciation rises by the re-based amount. Negative: expensing > eligible basis → `UNSUPPORTED_ELECTION`, no marker written.

## F-TAX-03 — Medium — `get_tax_forms` what-if assetClass does not move form depreciation
Evidence: schedule uses validation election (`finance-filings.ts:116-138`), form uses state/recorded class (`:126`).
Fix: pass validation election into the readout — compute form via a `stateDerivedTaxPosition` overload taking assetClass (or temporarily override through `taxElectionState(state, assetClass)` in `finance-filings.ts#get_tax_forms` invoke) so `form.depreciationCents` matches schedule year-1.
Regression positive: what-if `assetClass=grain_bin` (10y) → form.depreciationCents equals 10y schedule first-year+bonus basis. Negative: no what-if → unchanged defaults.

## F-TAX-05 — Medium — prepaid-input cap uses income as its base
Evidence: `prepaidInputCapCents(incomeCents)` (`tax.ts:148`) vs documented 50% of non-prepaid deductible expenses (`calibrated-finance.ts:466-473`); flows into deductions in position/audit ceilings.
Fix: in `taxElectionState` compute non-prepaid deductible expenses from ledger expense accounts (excluding prepaid_expenses movements) and pass that; keep income only for qualified-farmer test.
Regression positive: income 10M, deductible expenses 2M → cap 1M (not 5M) in `get_tax_forms`. Negative: zero expenses → cap 0 even with high income.

## F-TAX-06 — Medium — three penalty paths can stack; audit ceiling uses post-filing election
Evidence: filing unsupported assessment (`finance-tax.ts:254-262`), `taxAuditNight` recomputes unsupported vs *current* `taxElectionState` (`tax-audit-night.ts:69-78`), `postUnderpaymentPenalty` (`tax.ts:737-777`).
Fix: snapshot supported deductions in the `tax_filed:` marker at filing (extend marker fields) and have `taxAuditNight` read the snapshot; add a shared `tax_penalty:<y>` guard so audit and underpayment don't both post for the same shortfall line.
Regression positive: file with supported deductions, then buy assets (ceiling moves) → Night audit posts nothing. Negative: file with unsupported deductions → exactly one assessment path posts.

## F-TAX-07 — Medium — `close_period` reopens ledger immediately; no late filing path
Evidence: `closed:false` restored (`finance-tax.ts:424`); unfiled year gets extension memo only (`tax.ts:628-665`), filing window is day≥300 current year (`finance-tax.ts:206-216`).
Fix: keep ledger closed and open the *next* year's ledger on year rollover (or restrict post-close postings to next-year-dated entries via `postLedgerEntry` year check); allow `file_tax_return` for yearIndex-1 after day 365 with late penalty via `postUnderpaymentPenalty` instead of extension-only.
Regression positive: after close, same-year posting rejects; next-year posting succeeds. Negative: second close same year → ALREADY_CLOSED (unchanged).

## F-TAX-04 — Low — `get_tax_status` caller `rateBps` diverges from filing rate
Evidence: `observe.ts:1737-1741` vs fixed 2000 in filing/position default.
Fix: ignore/echo `rateBps` as ignoredArg in `get_tax_status`, always 2000.
Regression positive: rateBps=0 → readout taxDue unchanged from filing position. Negative: none (read-only).

## F-TAX-08 — Low — land vs asset gain reclass asymmetry; `parcelClosingCostsCents` caller unverified
Evidence: land reclass conditional on account existence (`tax.ts:916-918`), asset unconditional (`:1001-1019`); `parcelClosingCostsCents` (`parcel-transfers.ts`) had no caller in greps run.
Fix: unify both through one helper (check account, else funds-only + notice); wire or remove `parcelClosingCostsCents`.
Regression positive: asset sale gain with no capital_gains account → funds-only recording, no throw. Negative: with account → reclass posts once (marker guard).

## Resolved / historical (not findings)
- TAX-01 (prompt "no public election mutation"): **stale** — `set_tax_election` live; residual gap is F-TAX-01 above.
- TAX-03: `close_period/get_balance_sheet/get_cash_flow_statement` registered + live (`finance-tax.ts:401-505`).
- TAX-04: `applyPendingAssetSaleGains` + `postTaxDepreciationNight` live via `financial-lifecycle.ts:393-394`; land gains via filing sweep + Night sweep.
