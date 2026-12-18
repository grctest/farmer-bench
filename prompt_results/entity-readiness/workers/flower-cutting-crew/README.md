# Flower cutting crew entity audit — source-verified re-run

Entity under audit: the **`flower_cutting_crew`** — hired/owner flower-cutting capacity only. Scope is the working capacity that makes a repeat-cut flower harvest happen: hiring/availability, the cutting specialty and skill, per-cut hours, fatigue/overtime, PPE and heat/injury safety, no-shows/reliability, the once-posted wage/owner-labour bill, and the work-order binding that actually harvests `cut_flowers` / `sunflower_flowers`. Home life, families, housing and off-duty time are out of scope.

## Persona and evidence

- **Seed:** `farmbench-audit-flower-crew-01` (fixed for this audit).
- **Ruleset:** `standard`.
- **Opening scenario:** one flower field with a hired hand available for hire, `cut_gloves` purchasable via `buy_ppe`, and a `flower_cooler` buildable before a cut.
- **Horizon:** 365 days, four phases/day, Night settlement.
- **Evidence class:** every material claim below is **source-verified** (derived from current source/docs). No dispatcher/LLM run was performed; runtime behavior is **not re-probed**. Prior report content is treated as **historical** lead only.

## Verdict

- **Overall: Partially functional.** The per-cut hours, wage posting, fatigue/recovery, `cut_gloves` PPE gate, reliability, cooler gate, once-keyed posting and bunch settlement are live and persisted. But the qualification seam is broken: the live flower harvest books operation `harvest` (mapped to `machine_operator`), so `SPECIALTY_FOR_OPERATION.cut_flowers = 'flower_cutter'` is unreachable; and the per-cut posting itself checks no cutter specialty, skill or availability. The crew exists as capacity but is not gated as a flower-cutting crew.
- **Technical support:** Partial — the labour/cost loop runs, but the advertised cutter specialty cannot bind a live cut and skill never reaches bunch value.
- **Economic viability:** **Not verifiable** from source alone (no runtime probe). Source-verified: a real labour cost is posted per cut (worker wage accrual or a state-derived cash fallback) and reaches NAV/net margin. It is not free. Crew profitability is not established by any single seed and skill does not change the realised bunch price.

## Stage results

| # | Stage | Result | Lead finding |
|---|---|---|---|
| 1 | Exposed | Pass (Low advertising gap) | FLC-06 |
| 2 | Reachable | **Fail** | FLC-01 (Critical) |
| 3 | Executed | Partial | FLC-01, FLC-02, FLC-03 |
| 4 | Effective | Partial | FLC-02 |
| 5 | Observable and recoverable | Pass (misleading qualification readout) | FLC-06 |
| 6 | Settled and durable | Pass | — |
| 7 | Repeatable and economical | Not verifiable | FLC-05 |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| FLC-01 | **Critical** | Live flower harvest books `harvest`/`machine_operator`; `cut_flowers`→`flower_cutter` mapping unreachable |
| FLC-02 | **High** | Per-cut posting checks no cutter specialty, skill or availability; skill never reaches bunch value |
| FLC-03 | **High** | No heat/injury roll at the synchronous cut posting |
| FLC-04 | **Medium** | `flower_cut` absent from `TASK_KINDS`/`CARE_TASKS`; its specialty gates are dead |
| FLC-05 | **Medium** | Per-cut hours saturate at 24 h on one worker and ignore crew size |
| FLC-06 | **Low** | `manage_workforce` under-advertises `flower_cutter`; observation reports unreachable `cut_flowers` qualification |

Full analysis and exact fixes: [findings-and-fixes.md](findings-and-fixes.md). Method and symbol resolution: [verification.md](verification.md).
