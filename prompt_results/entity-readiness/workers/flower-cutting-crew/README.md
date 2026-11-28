# Flower cutting crew — audit index

**Overall verdict: Not functional (source-verified) for the per-cut, skilled crew loop.** The ornamental flower enterprise itself gained a cut-window/grade/storage lifecycle, but the **working-capacity** loop requested here — a flower-cutting specialty, per-cut hours, and a crew bound to each bloom-window cut — is still absent. Technical support: a generic `harvest` work order can staff a flower cut with an ordinary `machine_operator` and books only generic hours; no cut-rate or specialty exists. Economics: **not verifiable** — no runtime probe was authorized.

**Audit frame:** seed `farmbench-audit-052` (fixed), ruleset `standard`, opening `buildStartingState(catalog)` default opening, day 1 morning, horizon 365 days / 1460 phase ticks. Workers are working capacity only — no home life in scope. No `bun test`, check chain, live provider or dispatcher probe. Runtime behavior is **not re-probed**.

## Stage documents

- [Stage 1 — Identity, hiring and discovery](stage-01-identity-hiring-and-discovery.md)
- [Stage 2 — Qualification for a flower cut](stage-02-qualification-for-a-flower-cut.md)
- [Stage 3 — Availability, no-shows and reliability](stage-03-availability-no-shows-and-reliability.md)
- [Stage 4 — Per-cut hours and the work-order binding](stage-04-per-cut-hours-and-the-work-order-binding.md)
- [Stage 5 — Fatigue, recovery and overtime](stage-05-fatigue-recovery-and-overtime.md)
- [Stage 6 — PPE, heat and safety](stage-06-ppe-heat-and-safety.md)
- [Stage 7 — Cost posting: wages and owner labour](stage-07-cost-posting-wages-and-owner-labour.md)
- [Stage 8 — Task assignment, delegation and observation](stage-08-task-assignment-delegation-and-observation.md)
- [Stage 9 — Interaction with the crop and implement](stage-09-interaction-with-the-crop-and-implement.md)
- [Stage 10 — Failure modes and recovery](stage-10-failure-modes-and-recovery.md)
- [Stage 11 — Profit, invariants and repeatability](stage-11-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification ledger](verification.md)

## Top current findings

| ID | Severity | Finding |
|---|---|---|
| F-01 | Critical | A flower cut books no per-cut hours and has no `stemCutRate` derivation; generic 2 h/phase-tick hours only |
| F-02 | High | No flower-cutting specialty; `SPECIALTY_FOR_OPERATION`/`WORK_ORDER_OPERATIONS` map no cut operation |
| F-03 | High | Owner labour settles at Night with `ownerLaborCostCents(0)` — owner cutting time is free |
| F-04 | High | No flower-cut standing duty or task kind; cut assignment is invisible as a cut-specific duty |
| F-05 | Medium | PPE profiles and heat safety are live but chemical/applicator oriented; no cut-resistant PPE or bloom heat gate |

(Also F-06, Low — skill is a value multiplier, not a shared hours source.)

## Now-fixed since the prior (stale) audit

- **The flower crop lifecycle is real and new:** `engine/flower-contract.ts` (cut windows, grade ladder, stems/bunch, net weight, `FlowerCuttingState`, `flowerHarvestReady`) and `crop-completion.ts#applyFlowerHarvestCompletion` persist cut counters and ornamental grade/bunch state (`:1250-1429`). This is crop-side, not crew-side, and does **not** resolve F-01/F-02. [source-verified]
- **Generic labor, fatigue, PPE, filings, no-shows, reliability and delegation are live** (`labor.ts`, `labor-system.ts`, `labour-compliance.ts`, `safety-system.ts`, `task-assignments.ts`, `delegation.ts`) — the stale claim that these systems were wholly absent is not repeated here; the gaps are the missing cut-specific bindings. [source-verified]
- **Correct hiring authority** is `engine/labour-management.ts` (British spelling); this folder cites that path and does not reproduce the misspelled `labor-management.ts` citation. [source-verified]

## Evidence labels

`source-verified` = read directly from current `src/`; `committed-artifact` = dated doc evidence; `runtime-probed` = none here; `historical` = stale report lead only. No runtime-success claim is made.
