# 05 — Tool exposure (prompt §3.5)

Question: do `infoAdviceToolEntries` and `infoValueToolEntries` register
reachable tools that surface these signals? **Evidence: source-verified.**

- `get_advice`: `tools/registry/info-advice.ts:234#infoAdviceToolEntries`,
  aggregated `tools/registry.ts:141`. Phase `'*'`, `readOnly:false` (paid
  reads charge), explicit closed `inputSchema` (`:246-270`, incl.
  `signalRef`/`adviceReadId` aliases the fallback table omits — handler and
  advertised schema agree). Dispatcher validation via
  `validateToolArgs` (`runner/tool-validation.ts:106`); availability via
  phase index (`registry.ts:673`).
  Purchase flow: dedupe key per source/topic/day
  (`DUPLICATE_ADVICE_REQUEST`, `:450`), funds gate only when cost >0
  (`INSUFFICIENT_FUNDS`, `:457` — zero-cost reads pass negative cash),
  owner-hours cap 16/day (`:468`), fee posting to `professional_fees`
  (`:593-612`), pending staging capped at `MAX_PENDING_ADVICE` 24 (`:671`).
  Readback: `signalRef` branch resolves delivered signals (`:301-339`);
  stale retained reads fail `STALE_ADVICE` (`:289-300`).
- `get_value_of_information`: `tools/registry/info-value.ts:77` in
  `infoValueToolEntries` (aggregated `registry.ts:143`). Its description
  says "descriptive only" and the handler returns `state` unchanged (`:119`)
  — true for sensors/subscriptions/scouting/trials rows, but it *does*
  surface live forecast calibration incl. price coverage (price-forecast
  audit 04). No sale effect, honestly labelled. Aliases `list_sensors`/
  `get_strip_trials`/`set_marketing_plan` reuse neighbour entries
  (`:46-75`).
- Night reachability: `advanceAdviceNight` is called by the finance system
  (`engine/finance-system.ts:199`) every Night tick — staged signals
  actually deliver in-season without any extra tool call.

**Works.** Both entries are registered, schema-explicit, phase-free, and
the purchase→Night-delivery→readback loop is closed.
**Gaps.** (a) VOI tool is descriptive-only for *advice value* — it never
scores delivered-signal accuracy (no such scoring exists, F-08-6).
(b) `get_advice` description claims basis signals are consumable via
`adviceBasisLockDecision` — no caller exists (06/F-08-3).
