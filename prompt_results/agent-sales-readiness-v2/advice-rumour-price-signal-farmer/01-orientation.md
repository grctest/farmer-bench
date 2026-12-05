# 01 — Orientation (prompt §3.1)

Question: can the agent see available advice sources and their published
accuracy before any sale? **Evidence: source-verified.**

- `get_advice` with no source (`tools/registry/info-advice.ts:384-430`)
  returns the full source table: id/kind/accuracy/bias/costCents/lagDays/
  ownerHours/conflictOfInterest/`coveredBySubscription` (`:357-373`), plus
  retained `adviceReads`, expiry `alerts` (→ `get_advice`), and
  `enablingTool:'get_advice'`. Free orientation read — no charge, no state
  change (`:386` returns original `state`).
- Observation side: advice reads carry published terms via
  `publishedAdviceTerms` (`engine/observe.ts:157`, sourced from
  `PUBLISHED_ADVICE_SOURCES`); the marketing slice exposes the latest
  delivered signal (`adviceSignalView`, `engine/observe-views.ts:1465` →
  `engine/market-advice.ts:666`) with accuracy/bias/capBps/expiry — but only
  when a marketing plan or forecast records exist (`:1461` gate), so a lone
  delivered signal with no plan/forecast is observation-silent until read
  back through `get_advice(signalRef=…)`.
- Rumours are in every `get_observation` (`tools/registry/observe.ts:346`)
  — orientation yes, usable content no (04).

**Works.** Accuracy/bias/cost/lag are published before purchase, exactly as
lat promises (`information-programs.md:15`).
**Gap.** Delivered-signal visibility in the main observation is conditional
on an unrelated plan/forecast seam existing (Low, fold into F-08-3 parity).
