# Stage 8 — Profit, invariants and repeatability

**Verdict: not verifiable as a run; invariants source-verified; economics not established and
bounded negative.** No fixed-seed 365-day run was executed (no runtime probe authorized), so the
profit reconciliation is source-derived only. `assertStateInvariants` does hold for every release
shape the tool can write.

Context (reasoning only; **no run**): seed `'1'`, ruleset `realism_v1`, opening `standard`,
difficulty `standard`, observability `full`, horizon `365` days / `1,460` ticks. The seed is
recorded for comparability only; nothing was executed.

## Trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Tool/schema | `release_beneficials`, `scout_field`, `harvest_field`, `sell_spot` | source-verified |
| Registration/availability | as stages 1–2 | source-verified |
| Handler | release (stage 2); harvest completion; sale paths | source-verified |
| Engine mutation | release record + `crop_protection`/`cash` posting; harvest lot mint | source-verified |
| Scheduler/Night caller | agronomy pass; Night finance composes the rest | source-verified |
| Persisted state | releases, quality history, lots, ledger | source-verified |
| Invariants | `assertStateInvariants` at Night close and on snapshot reads (`facade.ts#endPhase`, `tick.ts:116–118`); beneficial rules at `invariants-extra.ts:485–513` | source-verified |
| Observation | release view, expiry alert, harvest summary | source-derived |
| Ledger/NAV | expense at release; inventory value drops when a lot is consumed without a posting; harvest revenue/grade on the sale side; NAV sums `lot.valueCents` (`scoring.ts:771–773`) | source-verified |
| Scoring | terminal `computeNav` / `forcedLiquidationNav`; profit = terminal − opening | source-verified |

## Invariant reconciliation (source-verified)

For every state the release tool can produce:

- `activeReleases.length ≤ 6` because the engine checks before appending
  (`beneficials.ts:148–154`).
- Release ids are globally unique: `uniqueBeneficialReleaseId` scans all fields
  (`beneficials.ts:175–184`, `core/ids.ts:396–400`).
- `releasedDay ≤ untilDay ≤ 365`: `untilDay = min(365, day + 27)` with `1 ≤ day ≤ 365`.
- `beneficialId` is a published profile id.
- Beneficial lots have non-negative quantities (`invariants-extra.ts:2318–2326`).
- The release ledger entry balances (`postLedgerEntry` rejects unbalanced entries) and
  `finance.cashCents` is re-derived from the ledger (`beneficials.ts:211–214`).

What the invariants do **not** check: that a zero-quantity lot shadows the product, that the ledger
`inventory` balance agrees with the lot list after consumption, or that a same-day duplicate is
absent from the engine path. Those are the gaps behind BEN-02 and BEN-03.

## Profit reconciliation (source-derived, not a run)

For one release on an A-acre soybean field:

- Cost: `A × 2,000¢` cash + (if a lot exists) one lot worth 2,000¢ of inventory, with no expense
  posting for the latter.
- Revenue gain: bounded by the pest-quality recovery in stage 4, `≤ 0.075` quality per active day
  (0.1375 with an outbreak), integrated over ≤ 28 days and weighted 0.22 into the season quality
  index; the harvest price is the market quote for the produced bushels.
- Break-even would require the release to lift harvested revenue by 2,000¢/acre. On the soybean
  catalog ceiling (70 bu/ac × 1,150¢/bu = 80,500¢/acre) a 2.5% lift is needed. The bounded maximum
  for one release is roughly 0.4–0.5% of the ceiling (≈350–400¢) outside an outbreak and up to
  ~1.25% (≈1,000¢) in an all-outbreak season. Six releases still cost 12,000¢/acre and bound out at
  ~2.4% (≈1,900¢) normally, ~6.7% (≈5,400¢) in the best outbreak case.

Conclusion: **economic viability is not established and the published bands appear to make the
release a net loss on soybean** unless a run shows a larger grade/dockage effect than the quality
index bound suggests. This is exactly the kind of claim that requires a paired fixed-seed run.

## Repeatability

- Second season: the cap counts active releases only and the active predicate requires the current
  `yearIndex`, so a new season starts with zero counted releases (source-verified). Records are
  pruned on the next release.
- Second cycle within a season: allowed after the same-day guard and while active count < 6
  (source-verified).
- Terminal state: not verifiable without a run.

## Technical support vs economics

- **Technical support: partially functional.** The mechanism is present, single-sourced and
  settled; the repeatability blocker (BEN-02), the double charge (BEN-03) and the silent spray kill
  (BEN-04) remain.
- **Economic result: not established; bounded negative at current published bands.**

## Findings

- **BEN-02, BEN-03, BEN-04, BEN-10** as ranked in `findings-and-fixes.md`.
