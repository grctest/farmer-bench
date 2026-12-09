# Option position — findings and fixes

Severity legend as in the brief. **Counts: Critical 0 · High 1 · Medium 1 · Low 3.**
**Counts after enhancement: Critical 0 · High 1 · Medium 1 · Low 5.**

---

## OP-F1 (High) — `open_option` accepts a caller-chosen expiry that feeds the premium, allowing a short position to mint inflated premium

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts:735-745` (`open_option` reads `expiresYearIndex`/`expiresDay` from the caller), `src/farmbench/engine/options.ts:202-234` (`openOptionPosition` validates only ordering), `options.ts:87-115,137-162` (time value), `advanced-systems.ts:813-840` (short premium credited to cash).
- **Why it matters:** `daysRemaining` comes from the caller's dates, and time value is `sqrt(remaining/total) * catalogFloor * volatility`, so a caller can set an expiry later than the contract's `expiry_day` and increase the premium. For a `short` position the premium is credited to cash at open, and an expired short reverses nothing (`options.ts:431-443,486-490`). The engine is the counterparty, so this is a money-mint lever, not a transfer between real parties. Long positions merely overpay.
- **Re-verified (source-verified):** `advanced-systems.ts:735-745` still reads caller `expiresYearIndex`/`expiresDay`; `options.ts:206-234` checks only date validity and ordering, never `contract.expiry_day`; `advanced-systems.ts:813-829` credits short premium to cash; `options.ts:431-443` and `:473-498` still leave an expired short's premium unreversed.
- **Exact fix:** in `open_option` (or `openOptionPosition`), ignore caller expiry and use `contract.expiry_day` for the contract's crop year; if custom expiries are intentionally supported, clamp them to `<= contract.expiry_day` and to the run horizon. Add the supplied dates to `ignoredArgs` when overridden.
- **Regression scenarios:**
  - Positive: opening the same contract with `expiresDay = contract.expiry_day` and with a forged later `expiresDay` yields the identical `premiumCentsPerUnit` and `expiresDay`.
  - Negative: a short opened and left to expire OTM returns exactly the margin and keeps exactly the posted premium, with no extra cash from the forged expiry.

## OP-F2 (Medium) — `get_options` omits maintenance margin, margin-call amount and next deadline

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts:186-251` (`get_options`).
- **Why it matters:** `optionMarginCallCents` and the maintenance rate are computed in the lifecycle/market system (`options.ts:337-342,501-519`; `financial-lifecycle.ts:156-180`; `market-system.ts:1897`), but the status tool publishes only intrinsic/mark/mark source. An agent must infer a pending call from notices, which the brief classifies as material friction.
- **Re-verified (source-verified):** `get_options` (`advanced-systems.ts:186-251`) still omits maintenance margin, call amount and next expiry; both Night call sites still exist (`financial-lifecycle.ts:155-200`, `market-system.ts:1888-1929`).
- **Exact fix:** add `maintenanceMarginPct`, `maintenanceRequiredCents`, `marginCallCents` (computed from the current engine close), `expiresYearIndex`/`expiresDay`, and `enablingTool: 'settle_option'` to each position row.
- **Regression scenarios:**
  - Positive: a short position with margin below the maintenance floor reports a positive `marginCallCents` matching the Night call.
  - Negative: a long position always reports zero call.

## OP-F3 (Low) — `floorPriceCentsPerUnit` is persisted on the position but never read

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/options.ts:257-259` (stored) and `options.ts:392-498` (settlement ignores it); only `structuredMarketingPayoffCents` reads a floor (`options.ts:522-535`).
- **Why it matters:** the schema advertises a floor that has no effect on option exercise or settlement, which is misleading for an agent that sets it.
- **Re-verified (source-verified):** `options.ts:257-259` still stores it; the only floor consumer is `structuredMarketingPayoffCents` (`options.ts:522-535`), which reads its own argument, not the persisted position field.
- **Exact fix:** either remove the argument from `open_option` and the position type, or apply it in settlement (e.g. exercise if `underlying >= max(strike, floor)`).
- **Regression scenarios:**
  - Positive: with a floor above the strike, settlement uses the floor consistently with what is reported.
  - Negative: omitting the floor leaves the payoff byte-identical.

## OP-F4 (Low) — Expiry settlement substitutes the strike when the market quote is zero

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/financial-lifecycle.ts:81-92`.
- **Why it matters:** `marketPrice(...) || position.strikeCentsPerUnit` treats a legitimate zero quote as missing, forcing at-the-money exercise. This changes the realized payoff from the persisted market truth.
- **Re-verified (source-verified):** `financial-lifecycle.ts:81-85` still uses the `||` fallback (the same pattern is repeated for margin at `:166-168`).
- **Exact fix:** use `marketPrice(...)` directly (it is already finite/non-negative), or check for `undefined` explicitly instead of truthiness.
- **Regression scenarios:**
  - Positive: a zero underlying price expires an OTM call worthless.
  - Negative: an undefined market still falls back deterministically and is reported.

## OP-F5 (Low) — Option settlement carries no default memory; standing only prices the premium

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/options.ts:118-129`, `src/farmbench/tools/registry/advanced-systems.ts:749`; no `recordDefaultReputation` call in `financial-lifecycle.ts` or `advanced-systems.ts` option paths.
- **Why it matters:** the brief's reputation stage expects a default to be remembered. Here standing changes price at open, but a failed/abandoned short or margin call changes no counterparty standing.
- **Re-verified (source-verified):** no `recordDefaultReputation`/`adjustReputation` call exists in `financial-lifecycle.ts` or the option handlers in `advanced-systems.ts`; `options.ts:118-129` is the only standing consumer (grep over the two files).
- **Exact fix:** on forced short settlement or margin-call failure, call `adjustReputation`/`recordDefaultReputation` for the option counterparty (processor), and echo the standing factor in `get_options`.
- **Regression scenarios:**
  - Positive: a short margin-call liquidation lowers the counterparty score and the next premium reflects it.
  - Negative: a clean long expiry leaves standing unchanged.

---

## New findings (enhancement pass)

## NEW-01 (Low, source-verified) — `open_option` accepts a caller-supplied `positionId` without a uniqueness check

- **File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts:727-729` (caller id or `OPT-<year>-<day>-<length+1>`), `src/farmbench/engine/options.ts:202-260` (no check against existing positions), `src/farmbench/tools/registry/advanced-systems.ts:894-907` (`settle_option` resolves the first matching id).
- **Why it matters:** the default id is unique only because settled positions are never removed from the array; a caller can pass an id that already exists and create two positions with the same identity. `settle_option` then resolves the first match (possibly an already-settled one) and `get_options` returns ambiguous duplicate rows. It is not a mint because each position still settles at most once, but it is a state-identity defect.
- **Exact fix:** reject a `positionId` already present in `state.options.positions` with `VALIDATION_ERROR` and the existing id, or always append a `uniqueId` sequence suffix.
- **Regression scenarios:**
  - Positive: opening with an existing position id returns `VALIDATION_ERROR` and mutates nothing.
  - Negative: default ids remain unique across repeated open/settle cycles.

---

## NEW-02 (Low, source-verified) — Long-exercise `realizedCents` omits the premium paid, disagreeing with the expired case and the ledger

- **File/symbol:** `src/farmbench/engine/options.ts:408-429` (exercise branch), `:431-443` (expired branch), `src/farmbench/tools/registry/advanced-systems.ts:792-812` (long premium posted at open), `:949-987` (intrinsic posted at settlement).
- **Why it matters:** a long exercised option reports `realizedCents = intrinsic`, while a long expired option reports `-premiumTotal`. Lifetime P&L for a long is `intrinsic - premium`, so exercise overstates the result by the premium. The `marketing` ledger is correct (premium debit at open, intrinsic credit at settle), so only the published realized figure disagrees with the books.
- **Exact fix:** compute `realizedCents` as lifetime P&L consistently: long exercise `intrinsic - premiumTotal`, short exercise `premiumTotal + intrinsic` (already correct), expired branches unchanged; or derive it from the `marketing` account postings.
- **Regression scenarios:**
  - Positive: long premium 100, intrinsic 150 at exercise → `realizedCents` 50, equal to the marketing ledger net.
  - Negative: long expired worthless stays -100 and short OTM expiry stays +premium.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| OP-F1 | Confirmed (High) — caller expiry still feeds premium; contract expiry not enforced (`advanced-systems.ts:735-745`, `options.ts:206-234`) |
| OP-F2 | Confirmed (Medium) — `get_options` still omits margin/call/deadline |
| OP-F3 | Confirmed (Low) — persisted floor never read by settlement |
| OP-F4 | Confirmed (Low) — `marketPrice(...) || strike` at `financial-lifecycle.ts:81-85` |
| OP-F5 | Confirmed (Low) — no default memory in the option loop |
| NEW-01 | Added — unvalidated caller `positionId` (Low) |
| NEW-02 | Added — long-exercise realized P&L omits premium (Low) |
| — | Invalidated: none. Corrected: none. Superseded: none. Needs-runtime: OP-F1's live exploit magnitude (not authorized to probe). |

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-OPT-FLOOR` - Floor price not stored on plain options. Source: `tools/registry/advanced-systems.ts; engine/options.ts`. Test: `tests/unit/tools/enh-option-floor.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
