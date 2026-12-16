# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: observation caps advice expiry alerts at eight of sixteen retained reads

- Where: `src/farmbench/engine/observe-alerts.ts` (lines ~3057–3080) does `adviceAlerts(...).slice(0, 8)` while `src/farmbench/engine/info-state.ts#MAX_ADVICE_READS` is 16 and `recordAdviceRead` retains 16.
- Why it matters: an agent relying on the prompt can miss the expiry warning for half its reads and then use a stale read (or pay again unnecessarily). The get_advice listing shows all alerts, but the main observation does not.
- Fix: cap by severity (expired and ≤1 day first) rather than array order, publish `droppedAdviceAlertCount`, or surface a single aggregated alert naming the oldest reads.

## F2 — LOW: imagery status publishes advice for expired orders

- Where: `src/farmbench/tools/registry/imagery.ts` (lines ~77–105) maps every order through `imageryAdvice(order)`; `src/farmbench/engine/imagery.ts#imageryAdvice` takes no clock and never checks `imageryFresh`.
- Why it matters: a stale order still shows irrigation/nitrogen advice, while `applyImageryPrescription` would refuse it. The readout contradicts the settlement gate.
- Fix: pass the current date and return `advice: null` with a `stale: true` reason (and `enablingTool: 'order_imagery'`) when `imageryFresh` is false.

## F3 — LOW: read-clock expiry can precede delivery for lag-3 reads

- Where: `src/farmbench/tools/registry/info-advice.ts` line 614 sets `expiresAt = current + ADVICE_FRESHNESS_DAYS (3)`; `src/farmbench/engine/market-advice.ts` lines 328–329 set `dueAt = current + lagDays` (up to 3) and `signalExpiry = dueAt + 3`.
- Why it matters: the signalRef response returns both `expiresAt` (read clock, already past at delivery) and `signalExpiry` (live); an agent can wrongly conclude the delivered signal is expired.
- Fix: derive the read expiry from `dueAt` (or extend it by the lag), or label the two clocks explicitly in the tool response.

## F4 — LOW: `offsetInfoDays` is cosmetic

- Where: `src/farmbench/engine/info-state.ts#offsetInfoDays`; its only caller is the `provisionalLabelDay` display field in `src/farmbench/tools/registry/info-advice.ts` line 613.
- Why it matters: not a defect, but it is not a dating authority for signals; the audit records that the clamp-at-zero helper has no settlement role.

## F5 — LOW: imagery warning window can be skipped by a multi-day sleep

- Where: `src/farmbench/engine/imagery.ts#IMAGERY_EXPIRY_WARNING_DAYS` is 2 versus a 7–14-day revisit; no `DeadlineObservation` carries imagery expiry (unlike named contract/insurance deadlines in `src/farmbench/engine/observe-alerts.ts#namedDeadlines`).
- Fix: also publish imagery expiry as a deadline row so it survives a sleep window, or fire the warning at a fraction of the revisit period.
