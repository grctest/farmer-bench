# Gate 10 — Repeatable and economical

A second season terminates without harness faults; guard paths fail safely; support-cost evidence is separate from economic viability. Evidence class: **source-verified** plus **committed-artifact**; no runtime.

| Claim | Evidence |
|---|---|
| Horizon and terminal outcomes fixed | 365-day calendar, `bankruptcyReason`, `scoreFarmRun`; multi-year drivers exist (`runDispatcherNoopYears`, scripted `--years`) |
| Disposal paths fail safely | `chooseDisposalMethod` returns `{ok:false, code}` for `NOT_FOUND`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS` without posting; `disposeContaminatedEggs` returns `NO_SUCH_LOT`/`LOT_NOT_CONTAMINATED`; `disposeExpiredFinishedGood` refuses non-expired |
| Night passes guard state | `advanceWasteNightTick` is a strict no-op without the waste seam; pollution rider absent is a no-op; `advanceWasteInspectionNight` no-ops without waste state |
| No cash mint on a refusal | every refusal returns the original state; disposal posts a loss, never income |
| Support cost separate from viability | disposal duties, fines and premiums are expense postings; the score breakdown keeps NAV bases and profit separate; the committed scripted reference year is unprofitable on seeds 1–3 (README, `docs/reference/scripted-year-baseline.json`, committed-artifact, not re-run) |

Repeated refusals are free (no posting), so retrying a blocked disposal cannot accrue fees. Paid actions are once-keyed, so a retry cannot double-charge.

The only guard-shape concern in this domain is the liability under-accrual (F08-02), which lowers cost rather than causing a harness fault.

## Verdict

Gate 10 passes for this prompt's surfaces. No second-season fault is claimed or observed.
