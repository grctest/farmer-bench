# Stage 4 — Disposal path

**Verdict: Works, with two authorities.**
An agent can dispose of deadstock, and the action settles real cost. `husbandry_task task:dispose`
is the only disposal that also clears the deadstock sale gate. `manage_predation action:dispose`
pays a different price table and records the duty but leaves the sale gate blocked. A third price
appears in the waste inspection duty.

## What the docs promise

- `lat.md/community-welfare.md#Animal care`: `CARE_TASK_SPECS` publishes hours, cash cost and health
  delta for all 15 tasks; `dispose` is one of them.
- `lat.md/livestock-systems.md#Welfare and husbandry#Disposal compounding and pen recovery
  actions`: a paid disposal retires the herd's dead individual rows "so the deadstock sale gate
  clears once the renderer or compost task is recorded".
- `lat.md/environmental-systems.md#Waste handling`: `chargeWasteDuty` posts the published
  `wasteDutyCostCents` for collection, containment and disposal.

## What the code does

### `husbandry_task task:dispose` (`src/farmbench/tools/registry/animal-care.ts`)

- Generic care cost: `payCost(..., CARE_TASK_SPECS[task].costCents = 2,500, 'losses')`
  (`:586-591`; spec at `src/farmbench/engine/care.ts:124-129`).
- Method cost: renderer `5,000` c or compost `1,500` c (`:744-752`), posted to `losses`.
  Compost requires a bedding task within 30 days, else `COMPOST_COLD` (`:718-736`).
- Late fine: `LATE_DISPOSAL_FINE_CENTS` 15,000 when `disposalClock` says `DISPOSAL_LATE`
  (`:753-759`).
- Removes every dead individual row from the herd (`:775-789`).
- Records the `dispose` care task (`:603` → `recordCareTask`, `care.ts:515-592`).
- Returns `DISPOSAL_LATE` as the tool code when late, `OK` otherwise (`:824-826`).

So one renderer disposal costs 7,500 c (2,500 + 5,000), or 4,000 c compost, plus 15,000 c if late.

### `manage_predation action:dispose` (`src/farmbench/engine/predation.ts#chooseDisposalMethod`)

- Prices render `1,800`, compost `400`, bury `600` (`DISPOSAL_METHODS`, `predation.ts:138-167`),
  posts the cash, records a `dispose` care task (`:747-779`).
- Does **not** remove dead individual rows, so `DEADSTOCK_NOT_SALEABLE` persists after a
  successful, paid disposal.
- Only reachable for herds registered with `register_predation` (`predation.ts#registerPredation`).

### Other disposal-shaped paths

- `euthanize_livestock` (`animal-care.ts:1600-1728`) pays vet fee + `2,500`/head disposal, removes
  head, records a death movement and a `dispose` care task.
- `sellLivestock` transport mortality records a `dispose` care task without paying a disposal cost
  (`registry-livestock.ts:2999-3001`).
- `advanceWasteNightTick` prices the `dead_stock` duty at 22,000 c when the inspection samples it
  (`waste-system.ts:107-119`, `:707`).

## What works

- Disposal is expressible from the provider surface: `husbandry_task` advertises `task`,
  `method` and `disposalMethod` in its generated schema
  (`src/farmbench/tools/input-schema-fallbacks.json` → `tools.husbandry_task`).
- Costs are real balanced ledger postings, not notices.
- The disposal that clears the sale gate is the one documented to do so.

## What is broken or missing for an AI agent

1. **Wrong enabling tool on every routing surface.** The sale-gate refusal points at
   `manage_livestock action:depopulate` (`src/farmbench/engine/livestock-sale-gate.ts:124-137`),
   the observation points at bare `manage_livestock` (`observe-views.ts:1615`), the predation
   notice points at `manage_predation` (`predation.ts:1044-1045`), and the lifecycle verb guide
   (`src/farmbench/tools/livestock/lifecycle-verbs.ts#LIFECYCLE_VERB_GUIDE`) has no dispose verb
   at all. `depopulate` removes live head (`registry-livestock-followups.ts#depopulateFollowup`)
   and cannot clear a carcass problem. The correct hint is `husbandry_task` + `task: dispose`.
2. **Two disposal price tables for the same carcass**: 7,500/4,000 c (husbandry, including the
   care cost) versus 1,800/400/600 c (predation) versus 22,000 c (waste duty). A farm with the
   predation seam enabled can dispose for 400 c with compost while a farm without it pays 4,000 c.
3. **Only one disposal clears the gate.** After `manage_predation dispose` returns `OK` and
   charges cash, a subsequent sale still returns `DEADSTOCK_NOT_SALEABLE` because dead rows
   remain. That is a silent dead end for an agent following the `DEAD_STOCK_OVERDUE` notice.
4. **Disposing with no deadstock still charges.** There is no `deathOrdinals.length === 0`
   guard before the method cost (`animal-care.ts:677-752`), so an agent that disposes
   pre-emptively pays 7,500 c for nothing (and records a care task that cannot pair with a future
   death because pairing needs a later ordinal).
5. **Repeated calls in one phase charge repeatedly.** `payCost` runs before `recordCareTask`
   (`:586` vs `:603`), and `recordCareTask` silently dedupes a second same-tick call
   (`care.ts:532`), so the second call pays but leaves no additional record.
6. **Transport mortality gets a free disposal record** (`registry-livestock.ts:3001`): the care
   task is recorded although no carcass fee was paid, so the deadline clock treats it as handled.

## Fixes

- Add `if (deathOrdinals.length === 0) return { state, code: 'OK', data: { reason:
  'no deadstock on record' } }` before charging in the `dispose` block of `husbandry_task`.
- Make `husbandry_task task:dispose` the one disposal settlement: delete the paid disposal from
  `manage_predation dispose` (keep choose-method as a storage/attractant setting) or have it call
  the same helper, and have both remove dead individual rows through one `removeDeadIndividuals`
  helper.
- Replace the three price tables with one `deadstockDisposalCostCents(method)` authority (and one
  `dead_stock` duty that charges the remainder, not a fourth independent number).
- Point every refusal/notice at `husbandry_task` with `task: dispose`, including
  `livestockSaleEnablingTool('DEADSTOCK_NOT_SALEABLE')`.
- Record the transport-mortality dispose only after settling the disposal fee, or don't record it
  and let the normal disposal path handle it.
- Reorder the dispose handler so cost is posted only after the care record is accepted.

## Evidence ledger

| Claim | Evidence | Label |
|---|---|---|
| Dispose posts care + method cost and clears dead rows | `animal-care.ts:586-591,677-789` | source-verified |
| Predation dispose has different prices and no gate clear | `predation.ts:138-167,747-779`; `animal-care.ts:775-789` | source-verified |
| Wrong enabling tools | `livestock-sale-gate.ts:124-137`; `observe-views.ts:1615`; `predation.ts:1044-1045`; `lifecycle-verbs.ts` | source-verified |
| No-death dispose charges | `animal-care.ts:677-752` | source-verified |
| Transport mortality records free dispose | `registry-livestock.ts:2999-3001` | source-verified |
| Dead-stock duty 22,000 c | `waste-system.ts:107-119,707` | source-verified |
