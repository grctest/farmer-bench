# Option position — findings and fixes

Severity legend as in the brief. **Counts: Critical 0 · High 1 · Medium 1 · Low 3.**

---

## OP-F1 (High) — `open_option` accepts a caller-chosen expiry that feeds the premium, allowing a short position to mint inflated premium

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts:735-745` (`open_option` reads `expiresYearIndex`/`expiresDay` from the caller), `src/farmbench/engine/options.ts:202-234` (`openOptionPosition` validates only ordering), `options.ts:87-115,137-162` (time value), `advanced-systems.ts:813-840` (short premium credited to cash).
- **Why it matters:** `daysRemaining` comes from the caller's dates, and time value is `sqrt(remaining/total) * catalogFloor * volatility`, so a caller can set an expiry later than the contract's `expiry_day` and increase the premium. For a `short` position the premium is credited to cash at open, and an expired short reverses nothing (`options.ts:431-443,486-490`). The engine is the counterparty, so this is a money-mint lever, not a transfer between real parties. Long positions merely overpay.
- **Exact fix:** in `open_option` (or `openOptionPosition`), ignore caller expiry and use `contract.expiry_day` for the contract's crop year; if custom expiries are intentionally supported, clamp them to `<= contract.expiry_day` and to the run horizon. Add the supplied dates to `ignoredArgs` when overridden.
- **Regression scenarios:**
  - Positive: opening the same contract with `expiresDay = contract.expiry_day` and with a forged later `expiresDay` yields the identical `premiumCentsPerUnit` and `expiresDay`.
  - Negative: a short opened and left to expire OTM returns exactly the margin and keeps exactly the posted premium, with no extra cash from the forged expiry.

## OP-F2 (Medium) — `get_options` omits maintenance margin, margin-call amount and next deadline

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts:186-251` (`get_options`).
- **Why it matters:** `optionMarginCallCents` and the maintenance rate are computed in the lifecycle/market system (`options.ts:337-342,501-519`; `financial-lifecycle.ts:156-180`; `market-system.ts:1897`), but the status tool publishes only intrinsic/mark/mark source. An agent must infer a pending call from notices, which the brief classifies as material friction.
- **Exact fix:** add `maintenanceMarginPct`, `maintenanceRequiredCents`, `marginCallCents` (computed from the current engine close), `expiresYearIndex`/`expiresDay`, and `enablingTool: 'settle_option'` to each position row.
- **Regression scenarios:**
  - Positive: a short position with margin below the maintenance floor reports a positive `marginCallCents` matching the Night call.
  - Negative: a long position always reports zero call.

## OP-F3 (Low) — `floorPriceCentsPerUnit` is persisted on the position but never read

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/options.ts:257-259` (stored) and `options.ts:392-498` (settlement ignores it); only `structuredMarketingPayoffCents` reads a floor (`options.ts:522-535`).
- **Why it matters:** the schema advertises a floor that has no effect on option exercise or settlement, which is misleading for an agent that sets it.
- **Exact fix:** either remove the argument from `open_option` and the position type, or apply it in settlement (e.g. exercise if `underlying >= max(strike, floor)`).
- **Regression scenarios:**
  - Positive: with a floor above the strike, settlement uses the floor consistently with what is reported.
  - Negative: omitting the floor leaves the payoff byte-identical.

## OP-F4 (Low) — Expiry settlement substitutes the strike when the market quote is zero

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/financial-lifecycle.ts:81-92`.
- **Why it matters:** `marketPrice(...) || position.strikeCentsPerUnit` treats a legitimate zero quote as missing, forcing at-the-money exercise. This changes the realized payoff from the persisted market truth.
- **Exact fix:** use `marketPrice(...)` directly (it is already finite/non-negative), or check for `undefined` explicitly instead of truthiness.
- **Regression scenarios:**
  - Positive: a zero underlying price expires an OTM call worthless.
  - Negative: an undefined market still falls back deterministically and is reported.

## OP-F5 (Low) — Option settlement carries no default memory; standing only prices the premium

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/options.ts:118-129`, `src/farmbench/tools/registry/advanced-systems.ts:749`; no `recordDefaultReputation` call in `financial-lifecycle.ts` or `advanced-systems.ts` option paths.
- **Why it matters:** the brief's reputation stage expects a default to be remembered. Here standing changes price at open, but a failed/abandoned short or margin call changes no counterparty standing.
- **Exact fix:** on forced short settlement or margin-call failure, call `adjustReputation`/`recordDefaultReputation` for the option counterparty (processor), and echo the standing factor in `get_options`.
- **Regression scenarios:**
  - Positive: a short margin-call liquidation lowers the counterparty score and the next premium reflects it.
  - Negative: a clean long expiry leaves standing unchanged.
