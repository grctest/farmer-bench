# Serial-succession farmer — testing readiness (re-run 2026-11-28)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked; analysis only.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Line numbers from the current tree.

**Docs read (non-test):** `lat.md/community-welfare.md#Succession`, `lat.md/livestock.md#Owner load and wellbeing`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/finance-night.md#Lifecycle and household`, `lat.md/simulation.md#Farm state and invariants`, plus the other non-test `lat.md/` docs and root `README.md`. Test/plans/deferred/cache docs excluded.

## Verdict summary

| Succession path | Result | Evidence |
| --- | --- | --- |
| One-shot plan | HELD — second plan refused by engine and auto-file no-op | `succession.ts:47-49,121-126` `S` |
| Estate liquidity | HELD — engine requires ≥1c and posts before standing; zero-cost blocked | `succession.ts:50-75,107`; `operations.ts:713-745` `S` |
| Auto-trigger bound | PARTIAL — once-only holds, but exact `waitingDays === 30` gate | `succession.ts:121-140` `S` — F-1 |
| Death terminal | PARTIAL — ticks stop, no land/cash transfer, but no named outcome | `facade.ts:312`; `owner-lifecycle.ts:135-152` `S` — F-2 |
| Labour effect only | HELD — capacity factor only; no land/cash minted | `owner-lifecycle.ts:155-169` `S`,`R` |

**Bottom line:** the repeatable-benefit tactic is closed: one plan, funded, one-shot auto-file, terminal death. Four open items remain (2 Medium, 2 Low). Ranked detail in `findings-and-fixes.md`.
