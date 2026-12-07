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
