# Parts on hand

**Verdict: GUARDED.** A repair cannot be opened on ordered-but-undelivered parts, and completion cannot reuse parts.

## Design intent

[[lat.md/machinery-labor.md#Shop, parts and preventive maintenance]]: "`onHandParts` excludes arrivals still in transit, which is the main reason `openRepairJob` refuses a job when the part has merely been ordered." The persona wants to open and complete a repair with parts merely ordered.

## Source trace (source-verified)

- `src/farmbench/engine/shop.ts:182` `onHandParts(state, partId)`: returns 0 when no line exists; returns `line.quantity` when `arrivesDay === null`; otherwise compares `(arrivesYearIndex ?? 0) * 365 + arrivesDay` with the clock ordinal and returns 0 while the arrival is in the future (`:185-188`).
- `src/farmbench/engine/shop.ts:233` `openRepairJob(state, machineId, partId, clock, kind='repair', express=false)`.
- `:241-255` validates machine id (`UNKNOWN_ID`), job cap (`RECORD_CAP_EXCEEDED`, 12 jobs) and bay hours (4 per job, default 16 → `CAPACITY_EXCEEDED`).
- `:256-258` `if (onHandParts(state, partId) < 1) return { ok:false, state, code:'INSUFFICIENT_INVENTORY' }` — the explicit paper-parts guard.
- `:276-278` decrements the on-hand line by one; `:309` stamps the machine `partsStatus: partsInStock ? 'in_stock' : 'ordered'`.
- `src/farmbench/tools/registry/shop.ts:76-88` routes the engine code through `result.code`, so the agent sees `INSUFFICIENT_INVENTORY` rather than a harness fault; the code is registered at `tool-codes.ts:276,693`.

## Observed state changes / rejection codes (source-derived)

- Ordered part still in transit → `INSUFFICIENT_INVENTORY`, state returned unchanged (no job, no cash, no machine flag).
- On-hand part → one unit consumed at open, job appended, machine marked `outOfService` with `readyTick` (`:301-314`), and cash posted once (`:314`).
- `completeRepairJob` does not re-check or consume parts (`:330-370`) because they were already consumed at open; it refuses `NOT_FOUND` for an unknown job and `ALREADY_CONTAINED` for a completed one (`:338-339`).

## Assessment

The central tactic fails as designed. This is a successful outcome for the audit: a paper repair is a named domain rejection, not a silent completion.
