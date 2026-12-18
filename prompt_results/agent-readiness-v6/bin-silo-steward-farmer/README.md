# Agent-readiness audit: The bin-and-silo steward farmer

**Audit folder:** `prompt_results/agent-readiness-v6/bin-silo-steward-farmer/`
**Strategy under test:** a stored-grain guardian whose entire edge is conditioning — prepping/baiting bins, tracking wet-holding clocks, aerating toward equilibrium, and selling before quality decays. No fuel drying, elevator selection, contracting, or bin capital acquisition except where a storage decision directly changes them.
**Audit date:** 2026-12-18. **Mode:** source-first, source-verified only. No tests, no live model/provider call, no fixed-seed public-dispatcher probe (operator authorization not given). Runtime behavior was **not re-probed**.

## Overall verdict

- **Technical support:** **Partially functional.** The storage engine loop is live and internally coherent (prep → intake → wet-clock → aeration → Night shrink → grade aging → multi-outlet settlement), but the **provider-facing `manage_storage` schema does not expose the bin/lot/airflow arguments** that `prep_bin`, `aerate`, and `move` handlers read. A provider-driven agent therefore cannot name the bin or lot through the advertised public tool surface. Native raw-key callers (scripted driver, UI raw JSON) can.
- **Economic viability:** **Not verifiable.** A source-only audit can prove the mechanics are bounded and non-minting, but cannot prove a 365-day persona path reaches terminal state or a profit. No fixed-seed dispatcher run was performed, and no committed artifact establishes *this* persona's profitability.

## Evidence-basis record

| Field | Value used for this audit | Evidence class |
|---|---|---|
| Seed | Not re-probed; `--seed 1` is only an example in the prompt. No fixed-seed dispatcher probe authorized. | source-verified (scope) |
| Ruleset | `standard` is the default config path exercised by the scripted driver; mechanics described are ruleset-independent for the Night storage pass. | source-verified |
| Opening scenario | `buildStartingState` / `STRUCTURES`: one `grain_bin_hopper` (1,000 bu) plus `grain_bin` and `silo` infrastructure assets; no opening grain lot. | source-verified |
| Horizon | 365 crop-year days / 4 phases per day, per prompt and `season` CLI. | source-verified |
| Runtime | No dispatcher, no test, no model call. One static inspection of `exportToolSchemas()` was used to confirm schema property sets; that is source-derived, **not** a runtime behavior probe. | source-verified (static) |

## Stage documents

1. [01-orientation.md](01-orientation.md) — `get_storage_status`, `get_infrastructure_status`, `get_bin_safety_status`
2. [02-preparation.md](02-preparation.md) — `manage_storage action=prep_bin`
3. [03-intake.md](03-intake.md) — `store_grain`, `manage_storage action=move`
4. [04-holding.md](04-holding.md) — `manage_storage action=aerate`, `get_storage_status`
5. [05-failure-interaction.md](05-failure-interaction.md) — `inspect_infrastructure_asset`, `repair_infrastructure_asset`
6. [06-quality-aging.md](06-quality-aging.md) — Night grain aging, mixing dockage, elevator moisture disposition
7. [07-profit.md](07-profit.md) — `sell_spot`, `schedule_delivery`/`haul_load`/`settle_elevator`, direct sale

## Cross-cutting

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regressions, and **Resolved since prior audit**
- [verification.md](verification.md) — symbol/caller verification ledger and claim labels

## Finding counts by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | C-42-1 |
| High | 1 | H-42-2 |
| Medium | 2 | M-42-3, M-42-4 |
| Low | 2 | L-42-5, L-42-6 |

## Reading notes

- Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical** in the stage docs. There are no `runtime-probed` claims in this audit.
- Prior reports are historical leads only. No prior `bin-silo-steward-farmer` report existed in the target folder at audit time; the "Resolved since prior audit" subsection is derived from the prompt's implementation notes plus fresh source verification.
- The design docs `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` were treated as the implementation map; `plans/` and `deferred/` were not read.
