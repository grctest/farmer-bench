# Findings and fixes — biogas digester

All findings source-verified; fixes are proposals only.

## F-05 [High] Digestate guard codes are unregistered → harness faults

- Evidence: `diversified-enterprises.ts#applyDigestate:1101-1107` returns `NO_DIGESTATE_INPUT` and `:1082-1096` returns `ALREADY_APPLIED`; `grep -ow` for both in `tools/tool-codes.ts` is 0. `dispatcher.ts:1430-1440` converts any unregistered result code into `HARNESS_ERROR` (`harness: true`).
- Fix: add both codes to `CANONICAL_TOOL_ERROR_CODES`/`DOMAIN_REJECTION_CODES` in `tool-codes.ts`, or map them in `diversification.ts#apply_digestate` to registered codes with the same data.
- Positive regression: applying an existing lot to a fresh field returns `OK`, posts inventory→fertilizer, and records `lastDigestateDay`.
- Negative regression: applying twice on the same day returns `ALREADY_APPLIED` as a domain rejection with `harness:false`; applying with no lot returns `NO_DIGESTATE_INPUT` with `enablingTool: 'settle_biogas_revenue'`.

## F-09 [Medium] Digester status omits decision-critical fields

- Evidence: `diversification.ts#get_enterprise_status:360-404` returns raw `digesters` (id, installed year/day, capital, annual revenue, last settled year) and no `DIGESTER_MIN_HEAD`, `BIOGAS_REVENUE_IS_FLAT`, structure condition, settlement due day or digestate lot quantity. `buildDigester` publishes `requiredHead` only on the `SCALE_NOT_MET` path. `buildObservation#diversified` publishes counts only.
- Fix: extend `get_enterprise_status` and `buildObservation` with herd head vs `DIGESTER_MIN_HEAD`, `flatRevenue`, structure `condition`, `settlementDueDay`, digestate lot kg/value and `enablingTool: 'settle_biogas_revenue'`/`'apply_digestate'`.
- Positive regression: a 100-head farm can read the gate, due day and lot from status before acting.
- Negative regression: below 100 head the same read shows the shortfall and the `buy_livestock` enabling tool without mutating state.

## F-10 [Low] Digester records are not invariant-checked

- Evidence: `state/invariants-extra.ts#assertDiversifiedState:230-264` checks `MAX_ENERGY_SITES`, event heads/revenue/day and site fields, but never inspects `diversified.digesters`. No invariant bounds digester count, ids or `lastSettledYearIndex`.
- Fix: add digester checks to `assertDiversifiedState` (count ≤ 1 in current design, unique id, non-negative capital/revenue, year stamp within horizon).
- Positive regression: a legal one-digester state passes `runTick`'s `assertStateInvariants`.
- Negative regression: a forged second digester or negative capital fails with a domain-labelled error before persistence.

## F-12 [Medium] Digestate sale gate is wired to only one outlet

- Evidence: `diversified-enterprises.ts#byproductSaleGate:289-312` flags `digestate` as `NOT_SELLABLE` with `enablingTool: 'apply_digestate'`, but grep shows its only live caller is `tools/registry/market-channels.ts#manageMarketChannels:297`. Other sale tools resolve lots by productId without this gate.
- Fix: route every generic lot sale outlet (`sell_spot`, `sell_bulk_lot`, `sell_direct`) through `byproductSaleGate` before quoting.
- Positive regression: market-channels and spot sale both refuse a digestate lot with `NOT_SELLABLE`.
- Negative regression: no outlet can post cash for a `DIGESTATE-*` lot; the only use remains `apply_digestate`.

## F-13 [Low] Tool-layer coproduct posting changes reported revenue

- Evidence: `diversification.ts#settle_biogas_revenue:284-325` debits `other_income` and credits `utilities` for the digestate value and reports `revenueCents: result.revenueCents - coproductCents`, while the engine posts flat revenue plus an inventory debit (`:990-1023`). Cash is unchanged, but the reported revenue differs from the engine result.
- Fix: publish both `flatCashCents` and `coproductInventoryCents` in tool data instead of netting them into `revenueCents`.
- Positive regression: tool data reports 1,000,000¢ cash and ~20,000¢ inventory basis separately for 100 head.
- Negative regression: an agent reconciling ledger `other_income` against tool data finds no unexplained delta.
