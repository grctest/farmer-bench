# Stage 5 — Tool exposure

**Question:** do `infoAdviceToolEntries` and `infoValueToolEntries` register
reachable tools that surface these signals?

## What the source shows

- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` registers
  `get_advice` (order in the info domain, phase `'*'`), reachable through the
  dispatcher. It stages paid reads, returns provisional observations, resolves
  `signalRef` reads, and reports `ADVICE_FRESHNESS_WARNING_DAYS` alerts naming
  `get_advice` as the enabling tool.
- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` registers
  `get_info_value`, which scores interval coverage across weather and price
  forecasts and lists subscription/advisor catalogues. It is a read-only
  advisory report: it changes no state and no sale price.
- Both are in the standard registry (`TOOL_REGISTRY`) and filtered only by
  phase/availability like other tools.

## Verdict

**Advice tool: works.** **Info-value tool: advisory-only (F2)** — it helps the
agent decide but has no sale effect, which is expected for a value-of-information
read yet is recorded as a finding under the strict rule.

## Evidence

Source-verified: `tools/registry/info-advice.ts#infoAdviceToolEntries`,
`tools/registry/info-value.ts#infoValueToolEntries`.
