# Findings and fixes

## Resolved since prior audit

No prior audit used as proof.

## [INVALIDATED] FB-EQ04-01 — Never-configured combine escapes rotor/dockage loss

**Invalidated:** the harvest settlement, not the machinery Night pass, now applies combine loss. For an
opening combine `isCombine` is true from `equipmentId.includes('combine')`, a missing calibration
stamp is overdue by construction, so `baseRotorLossPct = COMBINE_ROTOR_LOSS_BASE_PCT` (2%)
(`crop-completion-harvest.ts:802-816`), it reduces lot quantity (`:846-850`, `:1319`), the lot is
created with `combineLossApplied: true` (`:1324`) and appended to inventory (`:1552-1557`), and a
`COMBINE_SETTINGS_LOSS` notice fires (`:1595-1610`). The machinery pass therefore skips the lot
(`machinery-system.ts:1521`) - it is redundant dead code for settlement lots, not an escaped loss.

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
- **Re-verified (guard only):** `applyCombineLoss` is at `machinery-system.ts:1449`, the guard at
  `:1466-1472`, the combine-kind restriction at `:1477-1482`, and the overdue/base-loss branch at
  `:1503-1513`; the lot-level skip is at `:1521` (source-verified). The guard is real but its
  consequence is already settled upstream.

## [INVALIDATED] FB-EQ04-02 — Wrong-header priced branch is unreachable by design

**Invalidated:** the priced branch is deliberately reachable. `create_harvest_work_order`
/ `harvest_field` accept `mismatchOverride`, stamp `headerMismatch: true` into the
effect (`registry-work-order-harvest.ts:405-441`, `:507`, `:790-844`, `:922`), the
capability gate permits binding when acknowledged
(`machine-capability.ts:838`, `:911`, `:944`), and settlement prices the mismatch
at `harvest.ts:843-844` via `headerMismatchOutcome` (source-verified). The
"confirm the stamp cannot be caller-supplied" question is answered: it is
caller-supplied by design.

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

## [INVALIDATED] FB-EQ04-03 — Rock presence source unverified

**Invalidated:** rock presence is derived from persisted field state:
`rockPresent: (field.stoneLoad ?? 0) > 0` at `crop-completion-harvest.ts:863`, and
the stone damage probability consumes `field.stoneLoad` at `:268`; the engaged
trap still suppresses the outcome (`harvest.ts:517-528`) (source-verified).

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

## Enhancement pass summary

| Finding | Disposition | Current evidence |
|---|---|---|
| FB-EQ04-01 | Invalidated | `crop-completion-harvest.ts:802-816`, `:1319`, `:1324`, `:1552-1557`, `:1595-1610`; `machinery-system.ts:1521` |
| FB-EQ04-02 | Invalidated | `registry-work-order-harvest.ts:405-441`, `:507`; `machine-capability.ts:838`, `:911`; `harvest.ts:843-844` |
| FB-EQ04-03 | Invalidated | `crop-completion-harvest.ts:268`, `:863`; `harvest.ts:517-528` |

Counts: 0 confirmed / 0 corrected / 3 invalidated / 0 new. Runtime was not
re-probed.
