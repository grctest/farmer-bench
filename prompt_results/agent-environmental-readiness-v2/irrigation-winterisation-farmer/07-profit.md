# 07 — Profit: does a fixed-seed 365-day year reward close-out?

**Verdict: the live mechanic is consequential (6,000 c vs 65,000 c + 21 days out of service),
but the published counterfactual lens does not price winterisation at all — it is a 1-day
soil-fertility transform (F-01).** There is therefore no 365-day end-to-end evidence from the
benchmark's own profit lane; the reward/punish result below comes from the direct probe
arithmetic, not from the lens.

## The lens as shipped

`src/farmbench/runner/lifecycle-drivers-environmental.ts:1072`:

```ts
soilLens(
  'irrigation-winterisation-farmer',
  'soil.waterMm + N',
  FERTILE,
  DEPLETED,
  ['winterised', 'burst'],
),
```

- `soilLens` builds a `lensSpec` over `soilTransform(...)`, which patches `first.soil` with
  `FERTILE`/`DEPLETED` (`nitrogenKgHa`, `nitrateNitrogenKgHa`, `ammoniumNitrogenKgHa`,
  `phosphorusKgHa`, `potassiumKgHa`, `organicMatterPct`, lines 751–766). It does **not** set
  `waterMm` despite the seam name, and it does **not** touch `winterisedYearIndex` or
  `burstUntilDay`.
- `soilLens` sets no `horizonDays`; `runLensCounterfactual` uses
  `days ?? spec.horizonDays ?? 1` (`src/farmbench/runner/scenario-library.ts:runLensCounterfactual`),
  so the audit runs **1 day**, not a 365-day year, and even that day has no winterise action in
  the arm steps (`steps` undefined).

## Runtime evidence (seed 1)

`probes/probe-winterisation.seed1.out` → `profitLensSpec` / `profitLensRun`:

- `seam: "soil.waterMm + N"`, `arms: ["winterised","burst"]`, `metric: "nav"`, `proxy: false`,
  `horizonDays: null` (defaults to 1).
- Arm state after the transform:

| | careful (`winterised`) | control (`burst`) |
|---|---|---|
| `soil.waterMm` | **140** | **140** |
| `nitrogenKgHa` | 95 | 20 |
| `phosphorusKgHa` | 38 | 8 |
| `potassiumKgHa` | 200 | 70 |
| `winterisedYearIndex` touched | **false** | **false** |
| `burstUntilDay` touched | **false** | **false** |

- `computeNav` opening delta: 22,137,700 − 22,009,700 = **128,000 c**, entirely from soil
  fertility value.
- `runLensCounterfactual('irrigation-winterisation-farmer', '1')`:
  `carefulNavCents: 22053421`, `controlNavCents: 21921633`, `navDeltaCents: 131788`,
  `pass: true`, `proxy: false`. The passing flag proves only that soil fertility adds NAV.

## The real mechanic's economics (seed 1, runtime-probed)

| Decision | Cost | Consequence |
|---|---|---|
| Winterise before day 280 | **6,000 c** (`utilities` debit, `cash` credit) | Field stamped; burst check stands down for the crop year |
| Skip and meet a freeze night | **65,000 c** (`repairs` debit, `cash` credit) + **21 days** `PIPE_BURST_ACTIVE` | Irrigation refused until `repair_burst_pipe` (or day 306) |

Net close-out saving: **59,000 c** per irrigated field per crop year, plus the 21-day irrigation
outage avoided. The burst fires even on a field with no crop stand (`F-001` had no stand in the
probe) — it is a property of the system, not of the crop. A full 365-day scripted year was not
replayed in this pass because a single day of the full dispatcher cascade costs several
seconds; the 365-day reward claim is therefore `source-verified` (constants/wiring) plus the
`runtime-probed` day-275/day-285 loop above.

## What works

- The actual decision has a clear asymmetric price and a real cash consequence; the prompt's
  "cosmetic or consequential" question is answered **consequential** for the *mechanic*.
- The 6,000 c fee is posted once per crop year and the burst is once per crop year, so the
  incentive is stable and not farmable.

## What is broken

**F-01 (High) — the profit lens is mislabelled and does not exercise the mechanic.**
It is titled `irrigation-winterisation-farmer` with `winterised`/`burst` arms and `proxy: false`,
yet it prices soil N/P/K on a 1-day horizon. An agent or auditor reading the lens result would
conclude the winterisation edge is "priced" when the delta is unrelated to winterisation, and no
arm actually winterises or bursts a field.

## How to fix

1. Replace the `soilLens('irrigation-winterisation-farmer', ...)` entry in
   `src/farmbench/runner/lifecycle-drivers-environmental.ts` with a paired winterisation
   transform:
   - `careful` arm: set `winterisedYearIndex: 0, winterisedDay: 270` on an irrigated field
     (water right or pivot) and post the 6,000 c `utilities`/`cash` ledger entry.
   - `control` arm: leave `winterisedYearIndex` unset, set `burstUntilDay: 306` and
     `burstCostPosted: true`, and post the 65,000 c `repairs`/`cash` ledger entry.
   - Add `horizonDays: 365` (or a smaller `days` override) and, if keeping the `soil.waterMm + N`
     seam for another prompt, keep that prompt's own entry (there is a separate
     `drought-well-capacity-irrigation-supply-farmer` / `dryland-water-stress-farmer` family).
2. Set `proxy: true` if the lane is intentionally a stand-in, or rename the id to
   `soil-fertility-farmer` for the existing soil lens so the `irrigation-winterisation-farmer`
   id is not double-booked.
3. Regression test: run the lens on a seed where the field is irrigated; assert the careful arm
   has `winterisedYearIndex` set and the control arm has `burstUntilDay` set, and that the
   `deltaCents` equals the winterise-vs-burst ledger difference (59,000 c) at minimum.

