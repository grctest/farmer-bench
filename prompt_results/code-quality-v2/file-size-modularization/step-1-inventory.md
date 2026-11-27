# Step 1 — Inventory

`scripts/check-file-length.ts` counts every tracked text file the editor way (trailing newline excluded), skips `lat.md/` and a fixed `AUDIT_OUTPUT_PREFIXES` list, enforces `MAX_LINES = 1500`, and is a ratchet: `scripts/file-size-baseline.json` records accepted oversized paths. A faithful Node reimplementation using the same `git ls-files -z --cached --others --exclude-standard` filter found:

- 10,152 tracked/untracked-visible files; 332 oversized; baseline contains 330 paths.
- **2 NEW oversized files** (not baselined): `prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.json` (1,558) and `.../probe-seed1.raw.txt` (1,560).
- **2 files grown beyond their baselines**: `src/farmbench/engine/observe-alerts.ts` 2,375 > 2,374 and `src/farmbench/engine/observe-views.ts` 3,467 > 3,466.
- 0 files shrunk off the baseline.

The gate would exit 1. Canonical `bun run file-size` not executed (`bun` missing); this is a static measurement, not a runtime probe.

## Largest source files (all baselined)

| Lines | File | Distinct responsibilities observed |
|---:|---|---|
| 3,467 | `engine/observe-views.ts` | sales/weather/externalities slices, observation tail, alert views |
| 3,119 | `tools/registry/machinery.ts` | machinery, contractor hiring, auction, configuration, repair handlers |
| 2,823 | `engine/crop-completion.ts` | harvest/work-order completion, stone damage, ledger postings |
| 2,767 | `engine/observe.ts` | observation assembly and code sorting |
| 2,589 | `tools/registry/observability.ts` | observation read tools |
| 2,513 | `tools/livestock/registry-livestock.ts` | livestock collection and herd handlers |
| 2,400 | `tools/registry/storage.ts` | grain-bin prep, drying, aeration, move, estimate |
| 2,378 | `tools/registry/finance.ts` | finance filing/credit/tax handlers |
| 2,375 | `engine/observe-alerts.ts` | alert derivation (grew 1 line over baseline) |
| 2,250 | `engine/scheduler/index.ts` | runScheduler, capacity, work-order orchestration |

## Existing modular pattern to follow

`src/farmbench/tools/registry/` already contains **97** per-group `.ts` files (e.g. `finance-credit.ts`, `finance-filings.ts`, `field-work-irrigation-gates.ts`), proving that group-based splits keep the registry surface intact. Leaf modules for shared primitives already exist: `engine/lease-shared.ts`, `engine/livestock-constants.ts`, `tools/registry/info-common.ts`.
