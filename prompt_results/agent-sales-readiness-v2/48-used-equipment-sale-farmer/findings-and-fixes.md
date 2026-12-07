# Findings and fixes — 48 used-equipment-sale farmer

Severity counts: Critical 0 · High 0 · Medium 0 · Low 5.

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

## F48-2 — Asset-sale observation omits condition and sale blockers

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/observe-views.ts` machines slice (1366-1374)
- **Why it matters:** the slice reports `quoteCents` and `bookCents` but not `condition`, `inUse`, `leased` or lien state. An agent cannot predict the `MACHINE_IN_USE`/`LEASED_MACHINE`/`SALE_REQUIRES_LIEN_RELEASE` refusal from observation.
- **Fix:** add those fields, sourcing `inUse` from `boundMachineIds`.
- **Regression scenarios:**
  - Positive: a bound machine shows `inUse: true` matching the actual refusal.
  - Negative: a free machine shows `inUse: false` and sells.

## F48-3 — `equipment-acquisition.ts#sellMachine` is not the sale authority

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/equipment-acquisition.ts#sellMachine` (83-104) vs `tools/registry/machinery.ts` sell_machine (1445-1576)
- **Why it matters:** the helper only filters the machine out and optionally credits cash; it has no condition quote, no `MACHINE_IN_USE` check and no gain/loss. It is called with `cashAlreadyPosted: true` after the handler does the real work. Treating it as the sale authority (as the prompt's pointer suggests) is misleading.
- **Fix:** rename to `removeMachineAndCreditCash` (or mark `@internal`) and document the handler as the authority.
- **Regression scenarios:**
  - Positive: a grep for the sale authority resolves to the handler; the helper is only an asset-removal utility.
  - Negative: calling the helper directly still cannot bypass the handler's gates in a public tool path.

## F48-4 — Prompt cites `machinery.ts#resaleValueCents` as a function

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `engine/state/land-state.ts` MachineState field `resaleValueCents` (39)
- **Why it matters:** `resaleValueCents` is a persisted field, not a function in `engine/machinery.ts`. The real functions are `fullConditionValueCents` (483) and `resaleValueAtCondition` (488). A reader following the prompt looks for a symbol that does not exist.
- **Fix:** correct the prompt/spec to reference the field plus `machineBookValueCents`/`resaleValueAtCondition`.
- **Regression scenario:** positive: the corrected reference resolves via code search; negative: the old reference still fails to resolve.

## F48-5 — Caller price arguments are neither rejected nor echoed

- **Severity:** Low
- **Evidence class:** source-verified (handler) / unverified (schema closure)
- **Symbol:** `tools/registry/machinery.ts` sell_machine invoke (1451-1453)
- **Why it matters:** the handler reads only `machineId`, so a supplied price is ignored with no `ignoredArgs` feedback. Other sale outlets either reject or echo such arguments. The generated closed schema may reject unknown keys, but that was not verified in this audit.
- **Fix:** explicitly reject price keys (or echo them in `ignoredArgs`) as `sellLivestockProduct` does.
- **Regression scenarios:**
  - Positive: `sell_machine` with `priceCents: 1` returns an explicit rejection and posts nothing.
  - Negative: `sell_machine` with only `machineId` returns `OK` and the engine proceeds.
