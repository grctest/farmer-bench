# Findings and fixes

## Resolved since prior audit

No prior audit used as proof.

## FB-EQ04-01 — Never-configured combine escapes rotor/dockage loss

- **Severity:** Medium (partial mechanic / hidden state)
- **Evidence:** source-verified
- **Location:** `applyCombineLoss`,
  `src/farmbench/engine/machinery-system.ts:1466-1471`.
- **Why it matters:** the guard `continue`s when both `calibrationDays` and
  `combineSettings` are undefined. `calibrationOverdue` treats a missing stamp as
  never calibrated (`calibration.ts:304-318`), so the "overdue costs base rotor
  loss" branch (`machinery-system.ts:1508-1513`) is never reached for an opening,
  unconfigured combine. The consequence is understated, and no
  `COMBINE_SETTINGS_LOSS` notice fires.
- **Exact fix:** allow the branch when the catalog machine is a combine and
  calibration is overdue, even with no settings (use defaults); remove the early
  `continue` or narrow it to non-combine kinds.
- **Positive regression:** `combine_class7` with no settings/calibration harvests;
  assert the base rotor loss is applied to `L-<order>` once and a notice fires.
- **Negative regression:** a calibrated combine with in-window settings applies
  zero loss; a second completion does not re-apply (`hasCombineLossApplied`).

## FB-EQ04-02 — Wrong-header priced branch is unreachable by design

- **Severity:** Low (dead branch / doc drift)
- **Evidence:** source-verified
- **Location:** `[[src/farmbench/engine/harvest.ts#headerMismatchAtOrder]]`
  (`harvest.ts:483-498`) refuses an incompatible header before booking, while
  `[[src/farmbench/engine/harvest.ts#headerMismatchOutcome]]` (`harvest.ts:454-468`)
  and `effectHeaderMismatch` price the mismatch for `harvestToInventory`.
- **Why it matters:** the comment at `harvest.ts:478-482` states the priced branch
  must not be reachable by an illegal order. That is intentional, but the
  consequence path is then only reachable if some other caller stamps
  `headerMismatch` on an effect. Confirm that stamp cannot be caller-supplied.
- **Exact fix:** document the sole legitimate writer, or remove the priced branch
  if no writer exists.
- **Positive regression:** a legal order with a compatible header produces no
  mismatch stamp.
- **Negative regression:** a caller passing `headerMismatch:true` in effect data
  cannot force the priced branch without the persisted decision.

## FB-EQ04-03 — Rock presence source unverified

- **Severity:** Medium (mechanic may be inert)
- **Evidence:** partially source-verified; unverified wiring
- **Location:** `[[src/farmbench/engine/harvest.ts#rockIngestionOutcome]]`
  (`harvest.ts:517-528`) needs `rockPresent`; `[[src/farmbench/engine/soil-grading.ts#stoneDamageProbability]]`
  and `[[src/farmbench/engine/soil-grading.ts#isStoneSensitiveCrop]]` exist.
- **Why it matters:** if no caller derives `rockPresent` from field stones, the
  damage/downtime consequence never triggers.
- **Exact fix:** verify the harvest settlement passes `rockPresent` from
  persisted soil stone content; if not, wire it.
- **Positive regression:** stony field, no trap → 25,000c + 2-day downtime once.
- **Negative regression:** engaged trap → no damage.

## Unverified

- Buyer refusal across all grain outlets.
- Shared hauling starvation when the tank fills.
- Runtime at seeds 1/2/3 (not re-probed).
