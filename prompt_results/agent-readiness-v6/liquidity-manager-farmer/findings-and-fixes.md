# Findings and fixes (V34)

Fixed setup: seed 42, current ruleset, `standard diversified farm`, 365 days.
Runtime: not re-probed. Counts: Critical 0, High 0, Medium 2, Low 2.

## Resolved since prior audit

### V34-01 (resolved) — `get_credit_status` caller overrides

- Evidence class: source-verified.
- File: `src/farmbench/tools/registry/finance.ts:1134-1165`.
- Re-derived: overrides (`rating`, `product`, `amount`, filed flags, down
  payment, storage, promo rate) apply only under `whatIf`; otherwise each key is
  pushed to `ignoredArgs`. Rate/tenor keys are always ignored.
- Regression: without `whatIf`, `rating: "A"` is echoed in `ignoredArgs` and the
  recorded rating is unchanged; with `whatIf: true` the hypothetical block
  reports the override.
- Re-verified: `src/farmbench/tools/registry/finance.ts:1134-1168`
  (source-verified) — the gate and the always-ignored rate/tenor loop still
  match.

## Medium

### M1 (FB34-M1 / V34-02) (Medium, corrected scope) — `get_lender_status` what-if shape differs from `get_credit_status`

- Evidence class: source-verified.
- File/symbol: `get_lender_status` `src/farmbench/tools/registry/finance.ts:1266-1337`
  vs `get_credit_status` `:1087-1165`.
- Why: the two credit reads accept different vocabularies and semantics for the
  same hypothetical question (lender: `receivablesCents`, `inventoryCents`,
  `haircutPct`, `debtCents`, `ebitdaCents`, `maxRatio`, `filedDocuments`,
  `tierCapCents`; credit: `rating`, `product`, `amount`, filed flags). An agent
  cannot carry one mental model across both, and `get_lender_status` has no
  hand-written schema documenting them.
- Correction (source-verified): the original key list was incomplete. The
  `get_lender_status` what-if branch also reads `day` (`finance.ts:1315`) and
  `openBreaches` (`:1321-1324`), and `rating`, `guaranteePct`,
  `guaranteedAmountCents` and `baseRateBps` (`:1326-1336`). `get_credit_status`
  additionally reads `cashFlowProjectionFiled`, `farmPlanFiled`,
  `downPaymentPct`, `newStorage` and `promotionalRateOffered` (`:1146-1150`).
  Whether the generated fallback schema admits every one of these keys cannot
  be checked here: `src/farmbench/tools/input-schema-fallbacks.json` is a single
  minified line and the no-bash constraint makes it unsearchable.
- Exact fix: publish one shared what-if argument schema/type in
  `src/farmbench/engine/credit.ts` and use it in both registry entries; add a
  hand-written `inputSchema` to `get_lender_status`.
- Positive regression: the same hypothetical (rating + amount + filed docs) yields
  consistent `hypothetical` blocks from both tools.
- Negative regression: a key unknown to both is rejected at validation.

### M2 (FB34-M2 / V34-03) (Medium, confirmed) — Payables-only projection is disclosed but incomplete

- Evidence class: source-verified.
- File/symbol: `project_cash_flow` `src/farmbench/tools/registry/finance.ts:1013-1072`.
- Why: `projectedBalanceCents = cash − obligations` (`:1054-1055`) with
  `receivablesModeled: false` (`:1062`). Scheduled income, receivables and
  parked orders are omitted, so the shortest-horizon `shortfallCents` can show a
  false wall for a farm with a near-term receivable. It is honestly labelled,
  not silently wrong.
- Exact fix: add a separate optional `receivables` leg reusing the scheduled
  items already scanned by `upcomingObligationItems`, keeping `basis` explicit
  (`payables_only` vs `payables_and_scheduled_income`).
- Positive regression: with a receivable inside the horizon, projected balance
  includes it and `basis` reports the wider mode.
- Negative regression: default call remains payables-only with the same numbers.
- Re-verified: `src/farmbench/tools/registry/finance.ts:1053-1069`
  (source-verified) — the arithmetic, `receivablesModeled: false` and the
  historical-only ledger leg are unchanged.

## Low

### L1 (FB34-L1) (Low, confirmed) — `get_lender_status` silently drops what-if arguments when `whatIf` is false

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/finance.ts:1304-1337`.
- Why: unlike `get_credit_status`, there is no `ignoredArgs` echo; a caller
  passing `debtCents` without `whatIf: true` gets a recorded read with no signal
  that the input was ignored.
- Exact fix: collect supplied hypothetical keys into `ignoredArgs` in the
  non-what-if branch.
- Positive regression: `ignoredArgs` lists every supplied hypothetical key.
- Negative regression: no keys supplied → `ignoredArgs` empty.
- Re-verified (source-verified): the non-what-if echo is only
  `ignoredRateArgs` (`:1274-1276`), returned as `ignoredArgs` (`:1493`), so all
  other hypothetical keys are dropped silently. The filter also excludes
  `baseRateBps` on purpose, so even that key is never echoed when ignored; the
  fix should cover it in the non-what-if branch.

### L2 (FB34-L2) (Low, confirmed) — Top-level `rateBps` does not follow the what-if decision

- Evidence class: source-verified.
- File/symbol: `get_credit_status` `src/farmbench/tools/registry/finance.ts:1213-1218`.
- Why: `decision` is computed from the hypothetical `product`/`rating`
  (`:1182-1187`) but the top-level `rateBps` always uses
  `authoritativeProduct`/`authoritativeRating`; only `hypothetical.rateBps`
  reflects the what-if. A reader can pair a hypothetical decision with a
  recorded rate.
- Exact fix: set top-level `rateBps` from the effective `product`/`rating` when
  `whatIf` is true, or rename it `recordedRateBps`.
- Positive regression: `whatIf` with rating A reports A's rate at top level.
- Negative regression: non-what-if output is unchanged.
- Re-verified: `src/farmbench/tools/registry/finance.ts:1182-1187,1213-1218`
  (source-verified).

## New findings (enhancement pass)

### NEW-01 (Medium) — `get_lender_status` what-if silently redefines `covenantBreached`

- Evidence class: source-verified.
- File/symbol: `get_lender_status` `src/farmbench/tools/registry/finance.ts:1291-1314`;
  `covenantBreached` `src/farmbench/engine/lender.ts:438-445`;
  `covenantResults` `src/farmbench/engine/lender.ts:469`.
- Why: the recorded path sets `breached = results.some((result) => result.breached)`
  over the full published covenant set (`finance.ts:1291-1292`), but the what-if
  path replaces it with `covenantBreached(debtCents, ebitdaCents ?? 0, maxRatio ?? 8)`
  (`:1310-1314`) — a single debt/EBITDA test. Because `ebitdaCents` defaults to
  0, `covenantBreached` returns `debtCents > 0` (`lender.ts:443`). A what-if that
  only overrides `receivablesCents` can therefore flip `covenantBreached`,
  `enforcementActive` (`:1488-1491`) and the derived `lineLimit`/`rollover` to
  values unrelated to the recorded covenant result, while `covenants` still
  shows the recorded full set.
- Fix: default every unprovided what-if covenant input to its recorded
  counterpart (or keep the recorded `breached` unless the caller supplies all
  inputs of that test), evaluate the full `covenantResults` for the hypothetical
  inputs, and label the hypothetical `covenantBreached` with its basis.
- Positive regression: `whatIf: true` with only `receivablesCents` leaves
  `covenantBreached` equal to the recorded value; overriding
  `debtCents`/`ebitdaCents`/`maxRatio` changes it consistently with the
  hypothetical `covenantResults`.
- Negative regression: non-what-if output is byte-identical.

## Enhancement pass summary

- V34-01: confirmed (source-verified, `finance.ts:1134-1168`).
- M1: corrected (incomplete key list; schema-key admission unverifiable under
  the no-bash constraint).
- M2: confirmed (source-verified, `finance.ts:1053-1069`).
- L1: confirmed (source-verified, `finance.ts:1274-1276,1493`); `baseRateBps`
  is never echoed.
- L2: confirmed (source-verified, `finance.ts:1182-1187,1213-1218`).
- NEW-01: new Medium (source-verified).
- Counts: confirmed 4, corrected 1, invalidated 0, new 1.
