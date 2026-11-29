# Stage 2 — Care ledgers — welfare-premium farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Gates | Evidence class |
|---|---|---|---|---|
| `husbandry_task` (feed/water/bedding/clean/vaccinate/deworm/foot trim/shear/inspect/vet/disposal), `manage_workforce` (`roster`/`run_round`/`gaps`) | `tools/registry/animal-care.ts`, `tools/registry/workforce.ts` | `engine/care.ts#CARE_TASK_SPECS/#recordCareTask/#daysSinceFed/#careStatus/#careDutyCoverage/#herdIsNeglected` | intervals, duty coverage, neglect recovery; vaccine cold-chain efficacy; care feed is inventory-backed | source-verified |

## Complete trace

Care-ledger truth, duty coverage and vaccine efficacy are wired; a completed task label alone is not treated as welfare proof. The prior WP-01 Critical mint path is **FIXED**. No stage-2 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
