# Findings and fixes: multi-year continuity

Ranked by severity. No runtime probe was authorized, so every finding is
source-verified or a documentation/evidence gap.

## MYF-01 (Low) — Stale symbol reference for lease notice recurrence

- **Evidence class:** source-verified.
- **File/symbol:** prompt/doc cites
  `src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay`; the definition is
  `src/farmbench/engine/lease-shared.ts:25` and `leases.ts:12` only re-exports it.
- **Why:** a reader following the reference to `leases.ts` finds an import, not
  the implementation. The function itself is correct and year-spanning
  (`termEndDay <= 365 ? 185 : termEndDay + 185`).
- **Exact fix:** update the reference to
  `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay`, or add a
  `// @lat`/re-export note in `leases.ts` stating it is re-exported.
- **Regression (positive):** a doc/link check that resolves every cited symbol
  to its defining file passes.
- **Regression (negative):** a stale citation to a re-export is reported rather
  than silently accepted.
- **Re-verified:** `missedNoticeRecurrenceDay` is defined at
  `src/farmbench/engine/lease-shared.ts:25-30` and re-exported in the block at
  `src/farmbench/engine/leases.ts:7-13` (line 12) (source-verified).
- **Fix assessment:** Valid as written. Prefer updating the reference rather
  than adding a re-export note; no code change and no hash risk.

## MYF-02 (Low) — No committed multi-year golden artifact

- **Evidence class:** committed-artifact (absence).
- **File/symbol:** `docs/reference/scripted-year-baseline.json` is a 365-day
  reference (`lat.md/runner-scripts.md:11`); no multi-year baseline exists.
- **Why:** the prompt's whole premise is that a one-year run cannot reveal
  year-boundary resets. Without a committed 2-year hash, a regression that
  resets a carrying seam would pass the current reference.
- **Exact fix:** add a `runScriptedFarmYears(seed, 2)` reference artifact and a
  `bun run reference:multiyear` script mirroring the existing year generator,
  asserting per-year NAV and terminal state hash.
- **Regression (positive):** the 2-year reference reproduces exactly on the
  current tree.
- **Regression (negative):** intentionally resetting one carried seam (e.g.
  `storedYearIndex`) makes the 2-year hash differ while the 1-year hash is
  unchanged.
- **Corrected (scope):** a committed multi-year artifact *does* exist:
  `docs/reference/consequence-wheat-730d-baseline.json` (49 lines,
  `days: 730`, seed 1, `standard` ruleset) asserts the year boundary at
  `dayOrdinal: 365` (yearIndex 0 day 365 -> yearIndex 1 day 1), the expected
  no-reset diff for wheat stand/vernalization/weed seedbank/lots/ledger/cash, and
  byte-identical replay, backed by `tests/unit/wheat-730d-replay.test.ts`
  (source-verified; `scripted-year-baseline.json` is still 365 days). It is a
  wheat boundary contract, not a full-farm 2-year trace, so the finding narrows
  to "no general multi-year full-farm golden".
- **Improved fix:** extend the 730-day boundary contract pattern to a full-farm
  `runScriptedFarmYears(seed, 2)` reference (per-year NAV, carried-seam
  snapshots and terminal hash), reusing the wheat artifact's compared-slice
  list rather than inventing a new schema.

## MYF-03 (Low) — Deferred-upkeep debt may be cosmetic in the default path

- **Evidence class:** source-verified doc claim; runtime not re-probed.
- **File/symbol:** `src/farmbench/engine/upkeep.ts`; doc
  `lat.md/machinery-labor.md:71`.
- **Why:** the doc states `get_upkeep` returns only the reserve proxy in
  `standard`, so debt accrual and haircuts may not affect economics there. The
  prompt expects upkeep debt to carry forward across years.
- **Exact fix:** confirm under the current ruleset whether `upkeep.ts` posts
  debt; if not, either enable the debt path or document that multi-year upkeep
  debt is not economic in this mode.
- **Regression (positive):** a 2-year scripted run shows a non-zero upkeep debt
  balance and a matching ledger liability.
- **Regression (negative):** a no-debt run keeps an unchanged hash.
- **Re-verified:** the ledger accrual is explicitly "realism_v1 only, observer
  posting" (`src/farmbench/engine/finance-upkeep.ts:61-77`), so in `standard`
  no cash/repairs posting occurs; `get_upkeep` returns `debtByCategory`,
  `debtLevels` and `debtVsClean` (`src/farmbench/tools/registry/finance.ts:837-847`)
  (source-verified). The conclusion "cosmetic in the default path" holds for the
  ledger; runtime magnitudes were not re-probed.
- **Fix assessment:** Valid. Prefer documenting the `realism_v1`-only accrual
  over enabling it in `standard` (enabling it would change every standard run's
  cash and hashes). See `NEW-01` for the imprecise doc sentence.

## New findings (enhancement pass)

## NEW-01 (Low) — `get_upkeep` doc says it returns "only the reserve proxy"

- **Evidence class:** source-verified.
- **File/symbol:** `lat.md/machinery-labor.md:71`; `src/farmbench/tools/registry/finance.ts:811-849` (`get_upkeep`).
- **Why:** the doc claims `get_upkeep` returns only the reserve proxy in `standard`, but the tool also returns `ledgerSize`, `deferredCount`, `debtByCategory`, `debtLevels` and `debtVsClean`. What is actually `standard`-limited is the *ledger accrual* (`finance-upkeep.ts:61-77`, realism_v1 only), not the disclosure.
- **Exact fix:** reword to "`get_upkeep` discloses the reserve proxy and deferred-debt levels in `standard`, but deferred-upkeep debt only posts to the ledger in `realism_v1`".
- **Regression (positive):** the doc sentence matches the tool's returned fields and the accrual gate.
- **Regression (negative):** the `realism_v1` accrual behaviour and the tool's field set are unchanged.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| MYF-01 | Confirmed | definition and re-export still at the cited files |
| MYF-02 | Corrected | a wheat 730-day boundary baseline exists; gap is the general full-farm trace |
| MYF-03 | Confirmed | `realism_v1`-only accrual verified; fix valid |
| NEW-01 | New | `get_upkeep` doc understates the tool's returned debt fields |

Counts: confirmed 2, corrected 1, invalidated 0, new 1. Runtime not re-probed.
