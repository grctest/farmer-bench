# Gate 7 — Recoverable at real cost

Regrade, test, cleanout, wait-out, repair and appeal are reachable, bounded and charged once; none restores premium value for free. Evidence class: **source-verified**; no runtime.

| Recovery action | Public tool | Cost | Bounded value gain | Residual damage kept | Once-only authority |
|---|---|---|---|---|---|
| Dry a wet lot | `manage_storage` `dry_batch` | fuel (gallons/bu/point) + commercial fee; service 15,000 c | lowers moisture, may clear `ELEVATOR_REJECTED` and sample cap; never restores a lost grade above the ladder | lot keeps its grade stamp and storage history; heat damage can be added | `src/farmbench/engine/drying.ts#dryerBatchOnceKey`, `#recordFinishedDryingBatch`, `#assertDryingBatchState` |
| Lab sample / regrade | `sample_lot` | 1,500 c per lot and test kind | a passing test records `residueTestResult` and can clear a residue hold for sale | a failed test stays on the lot and is refused by `lotConsumptionBlock` forever; only disposal removes it | once-only tool (`foodSafetyResidueLabToolEntries`), persisted result on the lot |
| Wait out withdrawal | none (time) | opportunity cost only | withdrawal ticks reach zero → gate clears | treatment record and procedure history remain | ticks are monotone; no tool can shorten them |
| Cleanout for IP | `cleanout`/work-order path | 2 h per machine + 1 h per bin (`cleanoutHoursRequired`) | satisfies cleanout evidence | 0/0 log is `no_evidence`, never `met` | evidence classified by `CleanoutEvidenceState` |
| Repair machine | `repair_machine` / shop job | parts + labour quote (`repairQuoteCents`) | condition gain | repair history, downtime | `repairLedgerOnceKey` binds the posting to machine and job; shop job completes once |
| Lien release | `pay_off_lien` then `release_lien` | payoff amount | unblocks sale | pledge marker remains in history with release marker | `recordLienRelease` is idempotent (returns the same list if already released) and requires the payoff artifact |
| Insurance appeal | `appeal_insurance_denial` | documents + 60-day window | restores the denied indemnity as other income if accepted | denial notice remains | outcome enum `not_denied`/`late`/`insufficient_evidence`/`accepted` |
| Certification reinstatement | certification tool | published fee from enrolled acres | restores premium eligibility | suspension record remains | `certificationReinstatementFeeCents`, `reinstateCertification` |
| Clean dairy spill / fire | `manage_dairy` `clean_spill`/`repair_fire` | 600 c per severity point | clears quarantine after one once-keyed disposal | residual severity decays 25% | `consumeDairyIncidentTick`, once per phase |

## Retry safety

- `dry_batch` replays hit the fuel/commercial once key, and the batch queue rejects duplicate ids or impossible status records (`assertDryingBatchState`).
- `sample_lot` is an agent-invocable once-only tool; its outcome is persisted on the lot, so a retry cannot re-roll the seeded draw.
- Refused-lot and contaminated-egg disposal use `postOnceKeyedLedgerEntry` with `refused-lot-disposal:<lotId>` / `contaminated-egg-disposal:<lotId>` and remove the lot, so a retry finds no lot.
- Lien release is a pure marker append; a second call returns the identical applications list.

## Residual damage

Recovery never resets history: grade ladders only move down, failed residue results persist, welfare/procedure multipliers persist, resistance accumulators persist, and lien release leaves the pledge record. This matches the "no free healing" requirement.

## Verdict

Gate 7 passes. The only deliberately irreversible refusal is a failed residue test, which the docs treat as a food-safety condemnation (disposal is the single lawful cure). No recovery path restores premium value for free.
