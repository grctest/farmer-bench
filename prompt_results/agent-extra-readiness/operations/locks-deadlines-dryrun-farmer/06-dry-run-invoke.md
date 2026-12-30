# 6. Dry-run invoke — a faithful preview without side effects

**Question:** does `invokeDryRun` return a faithful preview without side effects?

**Verdict:** no, for three tools. `invokeDryRun` is side-effect-free, but handlers that branch on `dry_run` — and the dispatcher's `advance_one_day` special case — make the returned preview claim `stateChanged: false` for calls that really do change state.

## Documented contract

- `lat.md/tool-domains.md#Dry run` (line 25) — "`invokeDryRun` deep-clones both state and arguments with `structuredClone`, calls the real handler on the clone, and returns the original state with a `DryRunPreview`: `previewDigest` is the canonical hash of the preview state, `previewChanges` lists sorted top-level sections that differ, and `stateChanged` reports whether any did. An agent therefore sees what would change without a commit."

## Source trace (live callers)

- `invokeDryRun` (`src/farmbench/tools/dry-run.ts:27-57`): clone → `tool.invoke(previewState, previewArgs, context)` → `canonicalHash(result.state)` → diff top-level keys → return original `state` with `data: preview`.
- Handler-level `dry_run` branches that compete with the wrapper:
  - `lay_up_machine` — `src/farmbench/tools/registry/machinery-logistics.ts:1638-1649` returns `PREVIEW_ONLY` and the *unchanged* state.
  - `unlay_machine` — `machinery-logistics.ts:1808-1818`, same pattern.
  - `bid_on_land_auction` — `src/farmbench/tools/registry/land-auctions.ts:506-507` (remembered in `auctionOutcome`, but it still mutates the clone).
  - `resume_work_order` — `src/farmbench/tools/registry/scheduler.ts:1350` treats `dry_run` as permission to bypass the caller-observed-args refusal.
- Dispatcher-owned special case: `advance_one_day` with `dry_run: true` — `src/farmbench/runner/dispatcher.ts:1423-1437` returns a hard-coded `{stateChanged: false, previewChanges: []}` envelope before any handler runs. `advance_one_day` lives in the `labor` domain (`src/farmbench/tools/registry/labor.ts:867-875`), which is in `DRY_RUN_DOMAINS`.

## Runtime evidence (`seed: "1"`)

From `probes/probe-dry-run.seed1.out`:

| Tool | Preview result | Real result | Verdict |
|---|---|---|---|
| `hire_worker` | `stateChanged: true`, `previewChanges: ["extendedSystems","finance","ledger"]` | hash changes | faithful |
| `lay_up_machine` | `code: "PREVIEW_ONLY"`, nested `{machineId, costCents: 8500, ...}`, outer `stateChanged: false`, `previewChanges: []` | `code: "OK"`, cash `10,000,000 → 9,991,500`, hash changes | **not faithful** |
| `advance_one_day` | `stateChanged: false`, `previewChanges: []`, `clock` unchanged | day 1 morning → day 2 morning, tick 0 → 4 | **not faithful** |

The `lay_up_machine` preview also maps `PREVIEW_ONLY` to status `rejected` (`ok: false`) because `PREVIEW_ONLY` is not in `INFORMATIONAL_TOOL_RESULT_CODES` (`src/farmbench/tools/registry-types.ts:434-452`), so an agent sees a failed call where a valid preview was returned.

## What works

- Normal wrapper-only tools (e.g. `hire_worker`) return an accurate diff and digest.
- Preview side effects never reach live state.

## What is broken or missing

- **F1:** `lay_up_machine` and `unlay_machine` short-circuit inside the handler before the wrapper can observe a state diff, so the preview reports `stateChanged: false` and `previewChanges: []` while the real call posts 8,500¢ and sets `laidUp`. `PREVIEW_ONLY` is also reported with `ok: false`.
- **F2:** `advance_one_day` is admitted for dry run purely because its domain (`labor`) is allowlisted, yet the dispatcher returns a synthetic preview claiming nothing changes while the real call advances a full day. The `rest_until_fit` exception named in the docs no longer exists.
- **F9:** the fleet-wide dry-run sweep (`tests/unit/runner/dispatcher-tool-matrix.test.ts`) fails at `set_tax_election` with `HARNESS_ERROR` because the handler returns the unregistered code `NO_BASIS` (`src/farmbench/engine/tax.ts:294,334`). An agent previewing that tool sees a harness fault instead of a preview.

## Fixes

- In `invokeDryRun` (`dry-run.ts:33-34`), drop `dry_run` from the args handed to the handler:
  `const { dry_run: _ignored, ...handlerArgs } = asRecord(previewArgs); tool.invoke(previewState, handlerArgs, context)`.
  Then remove the manual `input['dry_run'] === true` branches from `lay_up_machine`/`unlay_machine` (or keep them only for non-wrapped callers).
- Remove `advance_one_day` from dry-run admission (reject `dry_run` in `dispatcher.ts:1423` with `VALIDATION_ERROR` at `/dry_run`) or compute a genuine preview on the clone using `advanceSleepDays`/`advanceSessionPhase`.
- Add `PREVIEW_ONLY` to the informational-result set, or stop returning it now that the wrapper owns previews.
- Update the `rest_until_fit` note in `lat.md/tool-domains.md:25`.
- Register `NO_BASIS` in `src/farmbench/tools/tool-codes.ts` (or map it at `src/farmbench/tools/registry/finance-tax.ts:108`) so the `set_tax_election` preview returns a preview/domain code rather than a harness fault.

## Evidence classes

- `docs-verified`, `source-verified`, `runtime-probed` (`probes/probe-dry-run.seed1.out`), `test-verified` (`tests/unit/runner/dry-run-safety.test.ts`, `tests/unit/runner/dispatcher-tool-matrix.test.ts` dry-run previews).
