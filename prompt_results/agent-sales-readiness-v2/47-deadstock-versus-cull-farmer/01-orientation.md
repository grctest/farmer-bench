# Stage 1 — Orientation

**Verdict: Partial.**
`buildObservation` does publish deadstock disposal rows and cull candidates as distinct fields,
but neither field is decision-complete: the cull list is not sale-gated, the disposal row hides the
oldest carcass and points at a tool that cannot dispose of it, and no deadline-wall or alert entry
carries the disposal deadline.

## What the docs promise

- `lat.md/tools.md#Observations` says `buildObservation` projects "alerts, deadlines, notices,
  postings" into one bounded view, and that "Night notices that carry a deadline also reach the
  wall" through `recordNightNotice`/`scheduledDeadline`.
- `lat.md/livestock.md#Herds` says `get_herd_status` publishes care ages, neglect flag and reasons
  "so an agent can see due feed, water, bedding, vet and inspection work without hidden truth".
- `lat.md/environmental-systems.md#Waste handling` says dead stock gets a severity-scaled
  `deadStockDeadlineHours` and that Night notices for a missed pickup, uncontained spill and overdue
  regulator notice carry an `enablingTool`.
- `lat.md/marketing-channels.md#Unit-aware crop sale routing` and `lat.md/tool-catalog.md#Markets and
  logistics` describe one sale surface where failures name a specific code and a redirect instead of
  an opaque error.

## What the code does

- `SalesObservation` (`src/farmbench/engine/observe.ts#SalesObservation`) declares optional
  `culls` and `disposal` slices. `buildSalesObservationSlices`
  (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`) fills them, and
  `buildObservationTail` calls it (`observe-views.ts:5338`), so both reach the default observation.
- Cull rows (`observe-views.ts:1554-1587`) map every herd through `cullClassForHerd`, drop only
  `prime`, and publish `readQuoteCentsPerHead` from `defaultCullPriceCentsPerHead` +
  `cullPriceCurve`, with `enablingTool: 'manage_livestock action:sell'`.
- Disposal rows (`observe-views.ts:1589-1620`) publish `deathDay` (the **latest** death), one
  `deadlineHours` from `deadStockDeadlineHours` over live herd health/disease, `disposed`
  (any dispose task at or after that latest death), `daysSinceDeath`, and
  `enablingTool: 'manage_livestock'`.
- `get_herd_status` (`src/farmbench/tools/registry/foundation.ts`) publishes
  `disposalCompoundingPreview` from `disposalCompoundingPreview` and a `withdrawal` block whose
  `saleEligibility` is `checkLivestockSaleAllowed`
  (`src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`) — a withdrawal-only check.
- `get_waste_status` (`src/farmbench/tools/registry/operations.ts#operationsToolEntries`) reports
  collection due and recorded spills only; it has no deadstock row.
- `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts#namedDeadlines`) has no deadstock entry,
  and `criticalWakeAlerts` (`src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts`)
  wakes for zone/pen alerts and `WITHDRAWAL_ACTIVE` only.

## What works

- Deadstock and culls are at least *separate fields*, not one blended "animals to move" list.
- The disposal row carries the severity-scaled deadline (24–72 h) and days since death.
- `get_herd_status` carries the would-be compounding charge, which the sales slice does not.
- The sale opportunity list (`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`)
  publishes `sell_cull` and `livestock_processing` levers with the tool that performs them.

## What is broken or missing for an AI agent

1. **The cull list is not sale-gated and can name a deadstock herd.**
   `observe-views.ts:1554-1558` filters only `cullClass !== 'prime'`; it never calls
   `livestockSaleGate`. A herd with dead animals (or a quarantine/standstill/clinical hold) is
   advertised as sellable with `enablingTool: 'manage_livestock action:sell'`, and the agent only
   discovers the refusal at the sale call. Live-caller chain:
   `buildObservation` → `buildObservationTail` → `buildSalesObservationSlices` → `culls` rows.
2. **The disposal row measures from the newest death.**
   `observe-views.ts:1594-1596` takes `Math.max(...deaths)`, so a 3-day-old undisposed carcass is
   reported as `daysSinceDeath: 0` after a fresh death, and the `disposed` flag
   (`:1597-1600`) is "any dispose task at or after that day", not a per-carcass pairing. This
   disagrees with the compounding clock, which pairs deaths to disposals one-to-one
   (`src/farmbench/engine/care.ts#pairedDisposalClear`).
3. **The disposal row points at the wrong tool.** `enablingTool: 'manage_livestock'` names a tool
   whose published action enum (`src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`)
   has no `dispose` action. The only paid herd disposal is `husbandry_task task:dispose`
   (`src/farmbench/tools/registry/animal-care.ts`, description at `:364-371`).
4. **No deadline wall, alert or wake-up for disposal.** The only `DEAD_STOCK_OVERDUE` notice is
   emitted inside the opt-in predation seam (`src/farmbench/engine/predation.ts:1013-1049`), so a
   run that never registers predation never sees an alert, even while `advanceDisposalCompounding`
   charges. The `DISPOSAL_COMPOUND` notice (`src/farmbench/engine/livestock-husbandry.ts:1753-1768`)
   carries no `enablingTool`.
5. **`get_herd_status`'s sale block is withdrawal-only.** `checkLivestockSaleAllowed`
   (`src/farmbench/engine/livestock-health.ts:205-249`) returns withdrawal state only; it cannot
   report `DEADSTOCK_NOT_SALEABLE`, `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `CLINICAL_SICK` or
   `CERTIFICATE_REQUIRED`, so the "sale status" read and the real gate disagree.
6. **`get_waste_status` omits deadstock entirely** even though the same waste system owns the
   dead-stock duty and the 22,000 c charge.

## Fixes

- In `buildSalesObservationSlices` (`observe-views.ts:1554`), compute each herd's
  `livestockSaleGate` result once and (a) drop or annotate herds whose gate is not `OK`,
  (b) publish `blockCode` + `enablingTool` on the cull row, and (c) build the disposal row from
  `pairedDisposalClear` over all outstanding deaths, publishing `oldestOutstandingDeathDay`,
  `deadlineHours`, `hoursRemaining` (possibly negative), and `enablingTool: 'husbandry_task'`
  with `action: 'dispose'`.
- Add a `deadstock:<herdId>` entry to `namedDeadlines` (`observe-alerts.ts#namedDeadlines`) and
  to `criticalWakeAlerts` when `hoursRemaining <= 0`, sourced from the same pairing helper.
- Publish a deadstock row in `get_waste_status` beside collection and spills, and add the correct
  `enablingTool` to the `DISPOSAL_COMPOUND` notice.
- Make `get_herd_status` call `livestockSaleGate` instead of `checkLivestockSaleAllowed` for its
  `withdrawal`/sale block (keeping the withdrawal sub-fields), so one gate feeds read and write.

## Evidence ledger

| Claim | Evidence | Label |
|---|---|---|
| Culls and disposal are separate observation fields | `src/farmbench/engine/observe.ts#SalesObservation`; `observe-views.ts#buildSalesObservationSlices`; call at `observe-views.ts:5338` | source-verified |
| Cull rows are not sale-gated | `observe-views.ts:1554-1587` | source-verified |
| Disposal row uses latest death and any later dispose | `observe-views.ts:1594-1600` | source-verified |
| Wrong disposal enabling tool | `observe-views.ts:1615`; `registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` | source-verified |
| No deadstock deadline on the wall | `observe-alerts.ts#namedDeadlines`; `zone-observation.ts#criticalWakeAlerts` | source-verified |
| Herd-status sale block is withdrawal-only | `foundation.ts:415-419`; `livestock-health.ts#checkLivestockSaleAllowed` | source-verified |
| Deadstock alert only under predation seam | `predation.ts:1013-1049` | source-verified |
