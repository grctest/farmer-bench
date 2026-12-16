# Findings and fixes — deadstock versus cull

Verdict **READY-WITH-GAPS**: deadstock is clocked and priced, culls sell, and deadstock is explicitly unsaleable; disposal plumbing and the deadline pairing are the weak points.

## F1 [Medium] Disposal is paired to deaths by ordinal only

- **Where:** `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` (`:1560-1580`) and
  `pairedDisposalClear`.
- **Why:** a dispose task on the same day as another death can clear the wrong death, and severity is read from current herd health rather than at death.
- **Fix:** attach disposal to a death movement id and freeze severity at death.
- **Evidence:** source-verified.

## F2 [Medium] Disposal is spread across three tools with different semantics

- **Where:** `animal-care.ts:655-690`, `registry-livestock-followups.ts:1350`, `predation.ts:98`.
- **Why:** an agent can file a feed-safety lot disposal and still leave a dead animal outstanding, or file the care task in the wrong place.
- **Fix:** one `dispose_deadstock` action keyed to death ids, with the feed-safety lot path separately named.
- **Evidence:** source-verified.

## F3 [Medium] Two late-disposal prices

- **Where:** `LATE_DISPOSAL_FINE_CENTS` 15,000 (`livestock-husbandry.ts:1439`, `:1490-1500`) vs the
  compounding Night charge (1,500 c × 1.5^n, cap 30,000).
- **Why:** the status helper reports a fixed fine while the actual posting is geometric; they can disagree and the agent cannot tell which will bind.
- **Fix:** publish one charge authority.
- **Evidence:** source-verified.

## F4 [Low] Dead-animal disposal itself is free

- **Where:** dispose care task handlers.
- **Why:** no rendering cost is posted for the carcass, only a penalty for lateness.
- **Fix:** price disposal.
- **Evidence:** source-verified.

## F5 [Low] Deadstock rejection names no disposal tool/deadline

- **Where:** `registry-livestock.ts:2850-2885`.
- **Why:** explicit but not actionable.
- **Fix:** add `enablingTool: animal_care dispose` and the deadline.
- **Evidence:** source-verified.

## F6 [Low] Herd-level withdrawal can strand clean animals

- **Where:** `registry-livestock.ts:1649-1670`.
- **Why:** a partial withdrawal blocks the whole herd unless the agent names `animalIds`.
- **Fix:** default to clean animals and report the mixed cohort.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `deadStockDeadlineHours` is 24-72 h by severity and is used by the live Night
  compounding clock, observation and preview.
- **source-verified** Late disposal posts cash charges, cuts neighbour standing and seeds an outbreak.
- **source-verified** Selling deadstock fails explicitly with `DEADSTOCK_NOT_SALEABLE` and posts no cash.
- **source-verified** `saleGateForHerd` distinguishes deadstock from live cull/withdrawal gates.
- **source-verified** A live cull sale uses the engine cull quote, ignores caller prices and posts cash.
