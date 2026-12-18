# Findings and fixes — processing / custom slaughter

Lens: dressing yields, welfare multipliers, slots and fourteen-day receivables. Seed-1 and seed-29 dispatcher probes were run; the test suite was not. Severity is about agentic readiness of this loop, not about how often the path is used.

**Verdict: NOT READY for native tool-calling agents.** The receivable settlement core is real, but the send surface, slot accounting and value model have defects that block or distort the loop.

---

## F1 [High] `send_to_processing` provider schema cannot express a head count

- **Where:** `src/farmbench/tools/registry/markets.ts:1415-1424` (no `inputSchema`), narrowed by `src/farmbench/tools/registry.ts:392-407` (`mutationToolArgKeys`) in `registry.ts:435-465` (`fallbackInputSchema`).
- **Why:** `head`, `headCount` and `head_count` are in `fallbackArgKeysFor('send_to_processing')` but are dropped because the description never mentions “head”. The exported provider schema omits them (`additionalProperties: false`), while the handler requires `headCount > 0` (`markets.ts:1443-1450`). A native function-calling agent can only produce `VALIDATION_ERROR { headCount: 0 }`.
- **Sync contradictions:** `src/farmbench/providers/prompt.ts:168` advertises `headCount`; `tests/unit/w3-schema.test.ts:66` expects `head`/`headCount`; `tests/unit/tool-schema-parity.test.ts:94` expects `transport`/`weightKg`. The dispatch schema does contain `headCount` (probe), so text/JSON callers are unaffected.
- **Fix:** give the entry a hand-written `inputSchema` (species, herdId, headCount, pickupDay, transportCondition, transportHours), or add `send_to_processing` to `REQUIRED_TOOL_ARGS` with `headCount`/`head` alternatives and mention the arguments in the description. Re-run the schema-parity specs.

## F2 [High] Slot capacity is charged to the booking day, not the pickup day

- **Where:** `src/farmbench/tools/registry/markets.ts:1583-1599` (planner uses `state.clock.day`; `usedToday` from the booking day), `:1743-1762` (acceptance reads booked head for the booking day), `:1890-1901` (`dueDay = slot.slotDay`), `:1938-1951` (both ledgers written under the booking day). Keyed by `src/farmbench/engine/livestock-processing.ts:179-246`.
- **Why:** a delivery booked for tomorrow consumes today's capacity and can starve a same-day delivery; the pickup day's capacity is only charged when the booking happens on that day, so bookings made on different days for the same pickup day can overbook it. The alternate outlet only books when the slot is today (`registry-livestock-depth.ts:842-858`), so the two outlets disagree.
- **Evidence (seed 1 probe):** sending 20 head for pickup day 2 wrote `processorDeliveryUsage {"0-1":20}` and `processorSlotLedger {"prairie_processing:0-1":20}`; a following 35-head same-day send returned `NO_DELIVERY_SLOT` with `usedToday: 20`.
- **Fix:** key both ledgers on `slot.slotDay` (processor id + slot year/day), read capacity for that day in the planner and acceptance, and prune keys older than the run horizon.

## F3 [High] `process_livestock` mints meat at live weight with no dressing share

- **Where:** `src/farmbench/tools/registry/animal-care.ts:1153-1526`, specifically `:1332-1340` and the inventory posting `:1436-1441`; `src/farmbench/engine/animal-enterprises.ts:160-195` (`quantity = head * weightKg / KG_PER_LB`); settled later by `src/farmbench/tools/livestock/registry-livestock-sales.ts:646-701`.
- **Why:** for pound-priced products (pork, graded-carcass, meat-chicken) it converts **live** pounds into saleable meat, while `send_to_processing` applies 0.62/0.74/0.72 dressing (`markets.ts:1688-1708`). The same animal is worth 1.35× (swine), 1.61× (feedlot) or 1.39× (broiler) more through `process_livestock`, which also has no slot, acceptance or transport gate. The receivable outlet is economically dominated.
- **Fix:** share one dressing-yield authority across both outlets (species catalog field consumed by `livestockProductLotAmounts` and `send_to_processing`), and put the processed lot quantity on the dressed basis.

## F4 [Medium] Pickup-miss penalty strands receivable value and is NAV-neutral

- **Where:** `src/farmbench/engine/livestock.ts:683-745` (amount reduced, due day +3, no ledger write-off); `src/farmbench/engine/market-system.ts:1136-1173` (settles only the reduced amount); `src/farmbench/engine/scoring.ts:811,1063` (receivables at par).
- **Evidence (seed 29 probe, day-1 miss):** scheduled item went `301 → 271` and due day `1 → 4`, while `receivables` stayed `301` and cash was unchanged. After settlement, 30 cents remain forever. Cash falls but NAV does not, so the advertised 10% penalty has no scoring effect and the books carry an uncollectible asset.
- **Fix:** at the miss, post a balanced write-off (`losses` debit / `receivables` credit) for the reduction, or reduce the receivable at settlement with the same entry. Add a test that the receivable balance returns to zero after a missed pickup.

## F5 [Medium] `get_processor_queue` is a hypothetical plan, not a queue

- **Where:** `src/farmbench/tools/livestock/registry-livestock-depth.ts:98-138`; registered at `src/farmbench/tools/registry/markets.ts:2083-2095`.
- **Why:** it maps every live herd as if delivered today, never reads persisted `processing` scheduled items (`markets.ts:1890-1901`), ignores future-day slot-ledger bookings, and reports `queuePosition` as an array index. Its `capacityUsed` contradicts `remainingToday`.
- **Evidence (seed 1 probe):** `accepted [H-001 60]`, `capacityUsed: 60`, `dailyCapacity: 60`, yet `usedToday: 0`, `remainingToday: 60`.
- **Fix:** project persisted processing items (id, due day, amount, herd) plus per-day booked head from `processorSlotLedger`; label any forward plan explicitly as hypothetical; reconcile `capacityUsed` with `usedToday`.

## F6 [Medium] The persona lens for this scenario exercises no slaughter

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1395-1404` (lens 42), `:668-716` (`saleLens`).
- **Why:** `saleLens` always sells a hard-coded corn lot with `sell_spot`; the `meat` lot is created and then overwritten. The committed delta (`docs/reference/scripted-year-baseline.json`: `deltaCents 55910`, seed 3, `pass: true`) measures corn grade/price, not processing.
- **Fix:** give this lens a real processor lane (herd → `send_to_processing` → advance to due day → assert cash/receivable/standing), or mark it `proxy: true` and rename it to what it measures.

## F7 [Medium] A second acceptance helper is dead code

- **Where:** `src/farmbench/engine/livestock-depth.ts:393-411` (`processorDeliveryAccepted`); re-exported at `src/farmbench/engine/livestock.ts:788-804`; documented as unused at `src/farmbench/engine/livestock-tick.ts:2-5`.
- **Why:** no caller anywhere; it duplicates the *concept* of acceptance with different inputs (kg + SCC), inviting future drift between two authorities.
- **Fix:** delete it and its re-export, or make it the single acceptance helper if milk-side acceptance is intended. Do not keep two.

## F8 [Medium] No pre-sale processor quote or dressed-value terms

- **Where:** sale-only disclosure at `src/farmbench/tools/registry/markets.ts:1954-2015`; the quote group has `get_cull_quote` (`quotes.ts:424-482`, enabling `cull_livestock`), `get_calf_quote` (`:484+`) and `get_auction_quote` (`:532+`) but no processor entry; observation publishes only standing (`observe-views.ts:2015-2035`).
- **Why:** an agent must remove head before learning grade, dressing basis or payout. It cannot plan around the welfare floor, weight bounds or expected dressed value.
- **Fix:** add a read-only `get_processor_quote` (herd id → acceptance verdict, grade, dressing basis, transport/welfare multiplier, standing terms, expected payout range, next slot day) built from the same helpers the sale uses.

## F9 [Medium] The alternate processor outlet is unadvertised and the action enum is unused

- **Where:** `src/farmbench/tools/livestock/registry-livestock-depth.ts:512-904` handles `action === 'processor_delivery'`; `src/farmbench/tools/livestock/registry-livestock.ts:3596-3629` (`MANAGE_LIVESTOCK_ACTIONS`, no `processor_delivery`; the enum has no consumer); `src/farmbench/tools/livestock/livestock.ts:96-97` (description omits both processor verbs).
- **Why:** the verb is reachable only if an agent guesses the string. The lifecycle guide maps `pickup` to `sell_product` only (`lifecycle-verbs.ts:75-84`).
- **Fix:** either advertise both verbs in the description/schema, or remove `processor_delivery` and fold its behavior into `send_to_processing`. Wire or delete `MANAGE_LIVESTOCK_ACTIONS`.

## F10 [Medium] Two catalog processors, only `processors[0]` reachable

- **Where:** `src/farmbench/tools/registry/markets.ts:1426`, `src/farmbench/tools/livestock/registry-livestock-depth.ts:668-669`; catalog rows `prairie_processing` and `county_lockup` in `src/farmbench/catalog/data/markets/markets.json`.
- **Why:** `county_lockup` (the literal “County Custom Processing” plant) can never be used; there is no processor choice and no per-processor capacity or terms.
- **Fix:** accept an optional `processorId` resolved against the catalog, or remove the unused row and document a single plant.

## F11 [Low] Slot and acceptance refusals name no enabling tool

- **Where:** `src/farmbench/tools/registry/markets.ts:1601-1614` (`NO_DELIVERY_SLOT`), `:1763-1777` (`DELIVERY_REJECTED`); `registry-livestock-depth.ts:736-749`.
- **Why:** the persona explicitly tries a delivery outside available slots expecting a rejection that cites the enabling tool; the rejection carries only numbers. `DELIVERY_REJECTED` is accepted debt in `scripts/enabling-tools-baseline.json`, and the spread in the `NO_DELIVERY_SLOT` payload makes the enabling-tool scan count it as unverified (`scripts/check-enabling-tools.ts`).
- **Fix:** add `enablingTool: 'get_processor_queue'` (and a suggested `nextSlotDay`/reduced `headCount`) to both refusals; map acceptance reasons to remedies (feed/health/withdrawal/weigh).

## F12 [Low] Scheduled ids derive from array length

- **Where:** `src/farmbench/tools/registry/markets.ts:1892`, `src/farmbench/tools/livestock/registry-livestock-depth.ts:831`, `src/farmbench/engine/livestock-processing.ts:511`.
- **Why:** `PROC-<year>-<day>-<scheduled.length + 1>` can repeat after other scheduled items are removed; the invariant hub then rejects duplicate scheduled ids (`invariants.ts:1399-1400`) and crashes the run.
- **Fix:** allocate from a persisted high-water mark (the same pattern as `allocateWorkOrderId` / `nextSequenceAfter`).

## F13 [Low] Pickup notice points at the wrong tool and a herd field is never written

- **Where:** `src/farmbench/engine/observe-alerts.ts:4474` maps `PROCESSOR_PICKUP_MISSED → sell_product`; `src/farmbench/engine/state/herd-state.ts:185` declares `pickupMisses`, read at `foundation.ts:589` and validated at `invariants-sensing-marketing-water.ts:555-559`, but the Night pass only keeps a local counter (`livestock.ts:684-783`).
- **Why:** a `send_to_processing` receivable is told to use `sell_product`, and `pickupMisses` is always null.
- **Fix:** persist the counter on the herd (or delete the field/readout) and map the notice to the tool that actually booked the item (`send_to_processing` / `sell_product` / `manage_livestock action=processor_delivery`).

## F14 [Low] `horizonDays` unreachable on `get_processor_queue`; `days` silently ignored

- **Where:** handler reads `horizonDays` at `registry-livestock-depth.ts:124`; tool at `markets.ts:2083-2095`.
- **Why:** the provider schema and the closed dispatch schema both omit `horizonDays` (probe), while `days` is declared and never read or echoed.
- **Fix:** add `horizonDays` to the schema (bounded), or drop the parameter; remove or echo `days`.

## F15 [Low] Dressing shares are uncalibrated literals and two species ignore weight

- **Where:** `src/farmbench/tools/registry/markets.ts:1695,1700,1708` (0.62/0.74/0.72), `:1710-1714` (layer flat, sheep flat).
- **Why:** no catalog row, provisional-register entry or calibration band covers these shares; sheep/layer payouts are weight-blind.
- **Fix:** publish them as species catalog fields with provisional-register rows and a calibration band, consume them in every processing outlet (F3), and give sheep/layer a weight term.

## F16 [Low] Price aliases are silently dropped instead of echoed

- **Where:** `ignoredArgs` list `markets.ts:1726-1736` and `registry-livestock-depth.ts:657-663`; `REJECTED_PRICE_ARG_KEYS` at `input-schema-fallbacks.ts:752-762`; policy at `runner/tool-validation.ts:134-160`.
- **Why:** price keys are filtered out of the provider schema, and the policy only inspects declared keys, so a text caller can pass `priceCentsPerHead` with no echo and no rejection.
- **Fix:** include price aliases in `ignoredArgs` in both outlets (as other sale handlers do), or reject them explicitly.

## F17 [Low] `processorSlotLedger` grows without bound

- **Where:** writer `livestock-processing.ts:227-246`; validator `invariants-extra.ts:3145-3162`.
- **Why:** one key per processor per day is never pruned; over many years the state grows and every invariant sweep pays for it.
- **Fix:** prune keys past the settlement horizon in the Night pass.

## F18 [Low] `processorCapacityGate` in the queue is used only for `remainingHead`

- **Where:** `registry-livestock-depth.ts:106-110,133`.
- **Why:** it is called with a one-head probe and only `remainingHead` is published; `acceptedHead`, `deferredHead`, `overflow` and `code` are discarded, so it is not a booking decision.
- **Fix:** either use the full gate result in the queue readout or compute `remainingToday` directly.

---

## Verified working (positive findings)

- **source-verified + runtime-probed:** `send_to_processing` is registered (`markets.ts:1415-1419`), livestock-gated (`registry.ts:1041-1051`) and really mutates: head removal (`markets.ts:1871-1889`), receivable posting (`:1902-1913`), scheduled item (`:1890-1901`), slot ledgers (`:1938-1951`), standing (`:1914-1925`). Seed-1 probe: herd 60→58, receivable 301, item `PROC-0-1-1`.
- **source-verified:** `processorDeliveryAcceptance` has two live, enforcing callers (`markets.ts:1750-1777`; `registry-livestock-depth.ts:676-691`). It is not dead.
- **source-verified + runtime-probed:** `settleDueProcessing` runs in the Night market system (`market-system.ts:549-551`) and posts cash/receivables (`:1136-1173`). Seed-1 probe: `receivables 301 → 0`.
- **source-verified:** receivables are a NAV asset at par in both bases (`scoring.ts:811,1063`).
- **source-verified:** welfare/transport/standing/certification/late-sale multipliers all compose into the payout (`markets.ts:1806-1869`; `livestock-processing.ts:1120-1153`; `livestock-welfare.ts:74-90`).
- **source-verified:** the unified sale gate blocks standstill, quarantine, withdrawal and clinical sickness before head is removed (`markets.ts:1533-1565`; `livestock-sale-gate.ts`).
- **source-verified:** `get_herd_status` publishes the next pickup's weather risk from state (`foundation.ts:331-371`).
