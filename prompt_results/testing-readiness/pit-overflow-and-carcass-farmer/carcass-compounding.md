# Path: carcass compounding

Scope: undisposed dead stock past the deadline, the geometric disposal charge
and the seeded pathogen. Docs: `lat.md/environmental-systems.md#Waste
handling`, `lat.md/livestock-systems.md#Predation and barn hygiene`.

## Clock

`staleDisposalClock` (`src/farmbench/engine/livestock-husbandry.ts:1561`):

- Collects death-movement ordinals (`yearIndex * 365 + day`, `:1565-1567`) and
  pairs them with `dispose` care tasks (`:1569-1572`); a single dispose task
  clears only one death, so a record cannot erase several deaths.
- Uses the oldest outstanding death, rounds days, and derives severity from
  health/disease (`:1575-1585`).
- Deadline comes from `deadStockDeadlineHours(severity) / 24`; if
  `deadStockCompliance` passes it returns null (`:1585-1586`), otherwise
  `daysLate = max(1, floor(daysSinceDeath - deadlineDays))` (`:1590`).

## Price

`disposalCompoundCharge` (`src/farmbench/engine/livestock-husbandry.ts:1644`):

- `fineCents = min(30_000, round(1_500 * 1.5 ** daysLate))`
  (`DISPOSAL_COMPOUND_BASE_CENTS` `:1529`, `DISPOSAL_COMPOUND_GROWTH_PER_LATE_DAY`
  `:1531`, `DISPOSAL_COMPOUND_CAP_CENTS` `:1533`).
- `outbreakProbability = min(0.25, 0.03 * daysLate)` (`:1535-1537`, `:1656-1659`).
- `DISPOSAL_COMPOUND_PATHOGEN = 'enteric'` (`:1539`); the deadline constant is
  `2` days (`:1541`).

## Night settlement

`advanceDisposalCompounding` (`src/farmbench/engine/livestock-husbandry.ts:1674`),
invoked by `disposalCompoundingNight` from the Night composer
(`src/farmbench/engine/finance-system.ts:188`):

- Posts the fine with `payOrAccrue(..., 'fines', ...)` and rebalances cash
  (`:1703-1719`).
- Records a neighbour complaint (`:1720-1724`).
- Seeds `disease: { pathogen: DISPOSAL_COMPOUND_PATHOGEN, severity: 0.4,
  daysRemaining: 14, quarantined: false }` when an RNG draw on the
  `disposal.avian` stream is below `outbreakProbability` and the herd has no
  disease (`:1727-1753`).
- Emits a `DISPOSAL_COMPOUND` notice (`:1764-1779`).

## Finding F1 (high): compounding is one-shot per death movement

The settlement guard keys each post by
`DISP-<herdId>-<movementId>` (`disposalSettlementKey`, `:1553-1558`; keys built
at `:1692-1700`) and persists the keys in
`disposalCompoundedMovementIds` (`:1754-1762`). The skip is
`if (keys.length > 0 && keys.every((key) => settled.has(key))) continue;`
(`:1701`).

Because the key contains neither `daysLate` nor the day ordinal, the second,
third and later late nights for the same undisposed carcass are skipped
entirely: no growing fine, no growing outbreak probability, no daily notice.
The geometric growth in `disposalCompoundCharge` is therefore only ever applied
at the first late night's `daysLate`. The unit test pins only same-night replay
(`tests/unit/engine/p0-livestock-integrity.test.ts:411-422`), so it does not
catch the next-night regression.

This contradicts the documented intent "accrues a nightly charge that grows
geometrically with days late" (`src/farmbench/engine/livestock-husbandry.ts:1522-1528`)
and the prompt's objective 4 ("must raise the penalty per missed deadline").

Suggested fix: scope the settlement key to the charge (for example
`DISP-<herdId>-<movementId>-<daysLate>`), or keep a per-key last-charged
`daysLate` and re-post when it grows, while still suppressing a same-night
replay.

## Finding F6 (medium): the compounding clock follows the newest death

`staleDisposalClock` derives the age from
`const outstandingDeath = Math.max(...outstandingOrdinals);`
(`src/farmbench/engine/livestock-husbandry.ts:1575`), i.e. the most recent
undisposed death. Adding one fresh carcass therefore resets `daysLate` for the
whole herd and hides an older, overdue one. The sibling disposal gate in
`src/farmbench/engine/predation.ts:866-869` uses the oldest remaining death
(`reduce` with `Math.min`), and the doc comment at
`src/farmbench/engine/livestock-husbandry.ts:1523-1524` speaks of stock "past the
48 h severe-end deadline". Suggested fix: use the minimum outstanding ordinal in
`staleDisposalClock` to match `deadStockDisposalGate`.

## Score and state effects

- Cash/NAV: fine debited from `cash` (or accrued as payable by `payOrAccrue`) to
  the `fines` account.
- Standing: one neighbour complaint per charged night (`recordNeighbourComplaint`).
- Herd health: an `enteric` disease with severity 0.4 for 14 days, not
  quarantined.
- Notices: `DISPOSAL_COMPOUND`; the disposal gate in
  `src/farmbench/engine/predation.ts:1011-1051` additionally emits a
  `DEAD_STOCK_OVERDUE` notice with `enablingTool: 'manage_predation'`.

Runtime behaviour not re-probed.
