# Findings and fixes - withdrawal-subset farmer

Ranked by severity. Evidence classes: `source-verified (file:line)`, `runtime-probed`.

## F20-1 (Low) - no state invariant ties removed head or sale movements to an active withdrawal

- **Evidence:** `source-verified (src/farmbench/engine/state/invariants.ts:127, 1234)`,
  `source-verified (grep of src/farmbench/engine/state: only realism-contracts.ts:119-120,
  foundation-seams.ts:300-309 and invariants-foundation.ts:252-253 mention withdrawal)`.
- **What:** the "no sale survives with an active withdrawal" property is enforced by the
  tool-layer gates (`livestock-health.ts#checkLivestockSaleAllowed`,
  `livestock-cohorts.ts#saleGateForHerd`, `livestock-sale-gate.ts`). The invariant hub
  validates shapes, bounds, ledger balance and cross-field arithmetic, but does not
  check that a recorded sale/death movement with removed head happened outside an
  outstanding treatment course.
- **Why it matters:** invariants run on every validated tick and on persisted reads. A
  settlement path that forgot a gate, or a restored/replayed state, would be structurally
  accepted. The live paths probed all refuse, so this is defense-in-depth.
- **Fix:** add an optional-seam-safe livestock invariant: for each herd, for each
  movement of kind `sale`/`death`/`transfer` recorded while a treatment course was
  outstanding, require either that the movement predates the course or a persisted
  clear stamp; and require that no treatment record references an animal id already
  retired as sold. Return early when the herd has no treatments so opening states stay
  valid.
- **Positive/negative regression:** positive - the opening state and a herd with a
  cleared course still validate; negative - a hand-built state with a 48-tick course and
  a same-day sale movement is rejected by the hub.

## Confirmed-strong behaviours

- Longest outstanding course wins and names its blocking treatment (runtime).
- A herd-wide course blocks any `animalIds` subset; a scoped course blocks only the
  listed treated animals, and a scoped sale removes exactly the listed ids
  (`registry-livestock.ts:2826-2834, 2931-2949`), so the subset cannot move an unlisted
  treated animal (W-2 resolved by design).
- Lot-level withdrawal uses whole-herd truth (`matchingWithdrawalActive`), independent
  of any subset.
- Caller clear flags are inert and echoed; an undeclared one is refused at the schema
  (runtime).
- `orderStandstill` ignores a caller duration for a calibrated reportable pathogen:
  HPAI stayed 30 days (runtime).
- The `unreported` escape is restricted to avian HPAI, persists an evasion marker and is
  priced at the sale gate (runtime marker; source consumers
  `livestock-sale-gate.ts:740`, `registry-livestock-followups.ts:284`).
- A real treat-then-sell session returned `WITHDRAWAL_BLOCKED` with cash unchanged.
