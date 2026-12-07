# Findings and fixes — sprayer-hygiene farmer

Fixed setup for every regression: seed 42, current ruleset, opening scenario
`standard diversified farm`, horizon 365 days. No runtime probe was authorized; all
findings below are **source-verified** unless noted.

---

## H-36-1 (High, source-verified) — Invented apiary notice coverage

- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (775-805),
  `#pollinatorNoticeActive` (867-883); consumer `src/farmbench/engine/crop-operations.ts:1011-1021`.
- **Why:** `notifyPollinators` validates only `fieldId`; any `apiaryId` (including a
  nonexistent one) is stored. `pollinatorNoticeActive` then filters only on `fieldId` and
  date, ignoring `apiaryId`. A notice naming an unknown apiary therefore suppresses the
  bloom-spray efficacy cut and reads as real coverage.
- **Exact fix:** in `notifyPollinators`, reject when `apiaryId` names no known apiary
  (return `{ ok: false, code: 'UNKNOWN_APIARY' }`); in `pollinatorNoticeActive`, also
  require that the notice's `apiaryId` still resolves to an active apiary.
- **Positive regression:** notify with a real apiary id → coverage active for 30 days;
  bloom spray gets full efficacy.
- **Negative regression:** notify with `apiaryId: "NOPE"` → `UNKNOWN_APIARY`; a pre-seeded
  bogus notice does not count as coverage and the bloom cut applies.

---

## H-36-2 (High, source-verified) — Stored pesticide is unlinked to spray inventory

- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide` (808-864),
  `#storageEfficacyFactor` (902-928); `src/farmbench/tools/registry-work-orders.ts:1990-2012`.
- **Why:** `manage_sprayer inventory` appends to `hygiene.storage`, but `spray_field`
  reserves chemical from `state.inventory` lots only. Nothing ever decrements
  `storage[].quantityL`, and `storageEfficacyFactor` applies a stored lot's expiry to every
  spray of that product regardless of which actual lot was consumed. Storage is a parallel
  cosmetic ledger: it neither supplies nor is consumed by spraying, yet it changes settled
  efficacy.
- **Exact fix:** either (a) make spray consume matching `storage` lots before/with
  `state.inventory`, decrementing `quantityL` FIFO, and compute efficacy from the consumed
  lot; or (b) drop the storage term from `sprayEfficacyMultiplier` and label storage as
  advisory-only in `status`/alerts.
- **Positive regression:** store 100L of product X, spray X → storage quantity decreases
  by the amount sprayed and efficacy reflects the consumed lot's age.
- **Negative regression:** store an expired lot of X but spray a fresh inventory lot of X →
  efficacy is **not** reduced by the unrelated expired stored lot.

---

## H-36-3 (High, source-verified) — Re-registration drops boom-spill and per-machine contamination records

- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer` (215-225).
- **Why:** the success branch rebuilds the seam with
  `{ machines, rinsate, notices, storage, contaminationByField }` and omits `boomSpills`
  and `contaminationByMachine`. Registering a second machine (or re-registering) silently
  erases uncontained boom-spill history (a High alert source) and per-machine
  contamination debits, letting a contaminated machine read clean.
- **Exact fix:** spread the existing record, e.g.
  `withHygiene(state, { ...(current ?? emptyHygiene()), machines: [...machines, { machineId }] })`,
  preserving `boomSpills` and `contaminationByMachine`.
- **Positive regression:** record a boom spill and a per-machine debit, then register another machine → both survive.
- **Negative regression:** (current behavior) after the same steps the spill and debit are gone; the fixed code must fail this negative case.

---

## M-36-3 (Medium, source-verified) — Per-machine contamination never consumed by field-level efficacy reads

- **File/symbol:** `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` (23-28).
- **Why:** this read path calls `sprayEfficacyMultiplier(state, productId, fieldId, clock)`
  without a `machineId`, so `contaminationFactor` falls back to the field-wide map. The
  per-machine map written by `recordContamination` only affects the settlement frame that
  just wrote it (and `status`), not subsequent efficacy reads. Combined with H-36-3, the
  per-machine debit is effectively write-only for the production loop.
- **Exact fix:** thread the machine id of the most recent spray order into
  `sprayEfficacyForField` (read `recentSpray.machineId`/`effectData.sprayerMachineId`) and
  pass it to `sprayEfficacyMultiplier`.
- **Positive regression:** contaminate machine A on field F; a later efficacy read for F
  with A bound reflects A's debit.
- **Negative regression:** clean machine A; a contaminated machine B's debit on the same
  field is not erased by A's cleanout (already true for the map, must hold for the read).

---

## M-36-4 (Medium, source-verified) — Stored-stock expiry clamped to the current year

- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide` (839-849).
- **Why:** `expiryYearIndex` is always `clock.yearIndex` and `expiryDay` is
  `min(365, day + shelfLifeDays)`. Stock bought late in the year gets an artificially short
  shelf life (day 360 + 180 → expires at 365, i.e. 5 days) and expiry can never cross the
  year boundary, so `storageEfficacyFactor` degrades it prematurely.
- **Exact fix:** compute ordinal expiry `day + shelfLifeDays`, then
  `expiryYearIndex = clock.yearIndex + Math.floor(ordinal / 365)`,
  `expiryDay = ordinal % 365` (with day-0 handling).
- **Positive regression:** store on day 360 with 180-day shelf life → expires ~180 days later in the next year.
- **Negative regression:** the current clamp makes it expire at day 365 of the same year.

---

## M-36-5 (Medium, source-verified) — Pollinator notice validity breaks at the year boundary

- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#pollinatorNoticeActive` (867-883).
- **Why:** the filter requires `notice.yearIndex === clock.yearIndex`, so a 30-day notice filed
  on day 350 expires at day 365 instead of day 380 (next year, day 15).
- **Exact fix:** drop the `yearIndex` equality and rely on the ordinal arithmetic
  (`now >= noticeOrdinal && now - noticeOrdinal <= 30`).
- **Positive regression:** notice on day 350, spray on next-year day 10 → covered.
- **Negative regression:** notice on day 350, spray on next-year day 20 (>30 days) → not covered.

---

## L-36-6 (Low, source-verified) — Misleading registration codes and dead enabling-tool hint

- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer` (201-211);
  `src/farmbench/tools/registry/sprayer-hygiene.ts:55-64`.
- **Why:** an already-registered machine returns `ALREADY_CONTAINED` (a containment code for a
  registration conflict), and a missing machine returns `MACHINE_NOT_FOUND`, so the
  registry's `NOT_FOUND → enablingTool: 'manage_sprayer register'` branch never fires for the
  missing-machine case.
- **Exact fix:** return `ALREADY_REGISTERED` for duplicates; in the registry map
  `MACHINE_NOT_FOUND`/`MACHINE_NOT_DELIVERED` to an `enablingTool` hint (e.g. `buy_machine` / `manage_sprayer register`).
- **Positive regression:** registering an unknown machine surfaces an enabling tool.
- **Negative regression:** duplicate registration returns a distinct `ALREADY_REGISTERED`, not a containment code.
