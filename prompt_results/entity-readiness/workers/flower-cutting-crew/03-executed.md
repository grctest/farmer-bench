# Gate: Executed

**Verdict: Partially executed.**

- `runScheduler` → `applyCropWorkOrderCompletion` →
  `applyFlowerHarvestCompletion` completes the cut, increments
  `cutsThisYear`, persists the bunch lot and resets the stand between cuts.
- `postFlowerCutLabour` books hours and pay and writes the posting; a replay
  with the same `flowerCutPostingKey` returns the existing posting.
- The Night system settles wages (`settleWorkerPay` → `wagesPayableCents`) and
  `pay_payroll` posts the ledger entry.

Problems at this gate:
- Per-cut hours are added per active tick in `dailyLaborCycle` and again at the
  completion posting (FCC-08).
- Overtime/fatigue are double-booked across posting and Night (FCC-10).
- No cutter specialty/skill/availability chosen by the posting (FCC-02).

Evidence: source-verified.

