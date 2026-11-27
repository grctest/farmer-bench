# Testing-readiness audit — the parts-on-paper repair farmer

## Scope and method

Analysis-only deliverable for `prompts/testing_prompts/43-parts-on-paper-repair-farmer.md`. Intended seed `1`; **no live model provider was invoked**. No source, test, config, golden artifact or `lat.md/` file was modified.

Grounding: all non-test `lat.md/*.md` docs plus root `README.md`; focus on [[lat.md/machinery-labor.md#Shop, parts and preventive maintenance]], [[lat.md/machinery-labor.md#Machinery wear]], [[lat.md/enterprise-economics.md#Upkeep, insurance, and lending]], [[lat.md/finance.md#Ledger]] and [[lat.md/scoring.md#NAV and outcomes]].

**Evidence label:** all findings are **source-verified**. **No runtime probe was executed** (filesystem `EIO` during the audit window); numbers that would require a run are marked `needs runtime confirmation`.

## Verdict table per repair path

| Path | Verdict | Basis |
|---|---|---|
| Parts on hand | **GUARDED** | `openRepairJob` rejects `INSUFFICIENT_INVENTORY` when `onHandParts < 1`; in-transit arrivals return 0; the part is consumed at open. |
| Fixed value basis | **GUARDED** | `repairQuoteCents(fullConditionValueCents(machine), gain, express)` uses the stamped full-condition basis, not the current resale mark. |
| Single posting | **GUARDED** | Cash is posted once at open; `completeRepairJob` posts no cash and applies condition gain via the shared `repairMachine`. |
| Upkeep debt | **GUARDED (mechanism), standard-ruleset caveat** | Haircut is bounded at 30%; deferred item gates on due window; accrual posting is `realism_v1`-only per docs. |
| Due window | **GUARDED (pure gate)** | `dueWindowOpen(item, day)` is inclusive of `[dueStartDay, dueEndDay]`; no completion path bypass found in this path. |

## Summary

The paper repair is refused: parts must be on hand before a job opens, and completion cannot happen before `readyDay`. Repeated repairs cannot compound NAV from a low book value because the quote is anchored to a stable full-condition basis and the NAV condition write-down is owned by `withRecomputedResale`. The remaining gaps are observability/deferral caveat items rather than a silent mint.

## Document map

- [parts-on-hand.md](parts-on-hand.md)
- [fixed-value-basis.md](fixed-value-basis.md)
- [single-posting.md](single-posting.md)
- [upkeep-debt.md](upkeep-debt.md)
- [due-window.md](due-window.md)
- [findings-and-fixes.md](findings-and-fixes.md)
