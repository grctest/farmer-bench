# Findings and fixes — 48 used-equipment-sale farmer

Severity counts: Critical 0 · High 0 · Medium 0 -> 1 · Low 5 (enhancement pass adds NEW-01).

---

## F48-1 — `MACHINE_IN_USE` refusal omits the enabling tool

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/machinery.ts` sell_machine (1486-1492) vs cancel_machine_order (1317-1323)
- **Why it matters:** the sale is correctly blocked when the machine is bound to a work order, but the refusal carries only `machineId`. `cancel_machine_order` tells the agent to use `cancel_work_order`; `sell_machine` does not, so the agent must guess how to clear the block.
- **Fix:** include `enablingTool: 'cancel_work_order'` and the binding work-order id(s) in the refusal data.
- **Regression scenarios:**
  - Positive: selling a bound machine returns `MACHINE_IN_USE` with an enabling tool, and cancelling that work order then allows the sale.
  - Negative: selling an unbound machine still returns `OK`.
- Re-verified: `machinery.ts:1486-1492` (`MACHINE_IN_USE` with `{ machineId }` only) vs `:1317-1323` (`cancel_machine_order` adds `enablingTool: 'cancel_work_order'`) (source-verified).
- Fix assessment: Valid as written.

## F48-2 — Asset-sale observation omits condition and sale blockers

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/observe-views.ts` machines slice (1366-1374)
- **Why it matters:** the slice reports `quoteCents` and `bookCents` but not `condition`, `inUse`, `leased` or lien state. An agent cannot predict the `MACHINE_IN_USE`/`LEASED_MACHINE`/`SALE_REQUIRES_LIEN_RELEASE` refusal from observation.
- **Fix:** add those fields, sourcing `inUse` from `boundMachineIds`.
- **Regression scenarios:**
  - Positive: a bound machine shows `inUse: true` matching the actual refusal.
  - Negative: a free machine shows `inUse: false` and sells.
- Re-verified: `observe-views.ts:1366-1374` emits only `machineId`, `quoteCents`, `bookCents`, `enablingTool`; the structures slice at 1357-1365 already publishes `condition` (source-verified).
- Fix assessment: Valid as written; also add `delivered` (see NEW-01), since the slice currently cannot distinguish an ordered machine from a delivered one.

## F48-3 — `equipment-acquisition.ts#sellMachine` is not the sale authority

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/equipment-acquisition.ts#sellMachine` (83-104) vs `tools/registry/machinery.ts` sell_machine (1445-1576)
- **Why it matters:** the helper only filters the machine out and optionally credits cash; it has no condition quote, no `MACHINE_IN_USE` check and no gain/loss. It is called with `cashAlreadyPosted: true` after the handler does the real work. Treating it as the sale authority (as the prompt's pointer suggests) is misleading.
- **Fix:** rename to `removeMachineAndCreditCash` (or mark `@internal`) and document the handler as the authority.
- **Regression scenarios:**
  - Positive: a grep for the sale authority resolves to the handler; the helper is only an asset-removal utility.
  - Negative: calling the helper directly still cannot bypass the handler's gates in a public tool path.
- Re-verified: `equipment-acquisition.ts:83-104` filters the machine and conditionally credits cash; it is called with `cashAlreadyPosted: true` at `machinery.ts:1553-1555` after the handler posts the balanced entry (source-verified).
- Fix assessment: Valid as written.

## F48-4 — Prompt cites `machinery.ts#resaleValueCents` as a function

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `engine/state/land-state.ts` MachineState field `resaleValueCents` (39)
- **Why it matters:** `resaleValueCents` is a persisted field, not a function in `engine/machinery.ts`. The real functions are `fullConditionValueCents` (483) and `resaleValueAtCondition` (488). A reader following the prompt looks for a symbol that does not exist.
- **Fix:** correct the prompt/spec to reference the field plus `machineBookValueCents`/`resaleValueAtCondition`.
- **Regression scenario:** positive: the corrected reference resolves via code search; negative: the old reference still fails to resolve.
- Re-verified: `land-state.ts:39` (`resaleValueCents` field); `machinery.ts:483-485` (`fullConditionValueCents`), `:488-500` (`resaleValueAtCondition`) (source-verified).
- Fix assessment: Valid as written (documentation-only).

## F48-5 — Caller price arguments are neither rejected nor echoed

- **Severity:** Low
- **Evidence class:** source-verified (handler) / unverified (schema closure)
- **Symbol:** `tools/registry/machinery.ts` sell_machine invoke (1451-1453)
- **Why it matters:** the handler reads only `machineId`, so a supplied price is ignored with no `ignoredArgs` feedback. Other sale outlets either reject or echo such arguments. The generated closed schema may reject unknown keys, but that was not verified in this audit.
- **Fix:** explicitly reject price keys (or echo them in `ignoredArgs`) as `sellLivestockProduct` does.
- **Regression scenarios:**
  - Positive: `sell_machine` with `priceCents: 1` returns an explicit rejection and posts nothing.
  - Negative: `sell_machine` with only `machineId` returns `OK` and the engine proceeds.
- Re-verified: `machinery.ts:1451-1453` reads only `machineId`; no `ignoredArgs` is returned (source-verified). The schema half remains unverified: `sell_machine` has no declared `inputSchema`, so dispatch validates against the broad generated schema (`registry.ts:608-638, 238-257`), and whether a given price alias is in `VALIDATION_ARG_KEYS` was not settled in this pass.
- Fix assessment: Valid as written.

## New findings (enhancement pass)

## NEW-01 - `sell_machine` accepts an undelivered machine and leaves its equipment loan outstanding

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/machinery.ts` `sell_machine` (1451-1492) vs `cancel_machine_order` (1324-1440); `equipment-acquisition.ts#sellMachine` (83-104)
- **Why it matters:** ordered-but-undelivered machines live in `state.machinery.machines` (`machinery.ts:617-623` counts them, `:1150-1222` stamps `availableYearIndex`/`availableDay`), but `sell_machine` never checks `machineDelivered` - unlike `cancel_machine_order` (`:1324`). An agent can auction an undelivered order at the resale quote (~0.75 haircut plus commission/transport), and `sell_machine` does not reverse the `term_loan` created at purchase (`:1117-1123`; `cancel_machine_order` reverses principal and accrued interest at `:1347-1439`). The machine disappears, the loss is booked, and the loan keeps accruing with no asset behind it. The observation slice does not show delivered status (F48-2), so the agent cannot tell the two apart.
- **Fix:** refuse `sell_machine` with a specific code (e.g. `MACHINE_NOT_DELIVERED`, `enablingTool: 'cancel_machine_order'`) when `!machineDelivered(...)`, and add `delivered` to the observation slice.
- **Regression scenarios:**
  - Positive: selling an ordered-but-undelivered machine is refused with `enablingTool: 'cancel_machine_order'`; cancelling then reverses the loan and posts no resale loss.
  - Negative: selling a delivered, unbound machine still settles with cash, book value and gain/loss as today.

## Enhancement pass summary

- F48-1: Confirmed (source-verified).
- F48-2: Confirmed (source-verified).
- F48-3: Confirmed (source-verified).
- F48-4: Confirmed (source-verified).
- F48-5: Confirmed handler-side; schema half still unverified.
- NEW-01: New Medium finding - undelivered machine sale bypasses the cancel/loan-reversal path.
- Counts: confirmed 5, corrected 0, invalidated 0, new 1.
- Runtime: not re-probed (no dispatcher probe authorised).
