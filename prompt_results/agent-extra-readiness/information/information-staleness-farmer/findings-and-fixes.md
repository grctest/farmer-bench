# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain (or the documented contract it contradicts). **No tests were run and no `--seed 1` dispatcher probe was executed**; all evidence is static source verification in the current checkout.

Counts: **Medium 2 · Low 5 · High 0 · Critical 0** (7 total).

---

## F1 — MEDIUM: observation shows at most 8 of 16 retained advice-expiry alerts, and only one stale read

**Where.** `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` (lines ~3034–3079): a single `.find()` selects *one* expired read for the `advice:stale:<id>` alert, then `adviceAlerts(...).slice(0, 8)` caps the pre-expiry stream. `src/farmbench/engine/info-state.ts#MAX_ADVICE_READS` is 16 and `recordAdviceRead` retains 16; `get_advice` (info-advice.ts lines 406–407, 765) publishes all of them.

**Live-caller chain.** `recordAdviceRead` → `infoNetwork.adviceReads` → `adviceAlerts` → `domainObservationAlerts` → `buildObservation` (`observe.ts` line 4682) → `selectPromptAlerts` (`providers/prompt.ts`, 25-alert cap).

**Why it matters.** An agent relying on the prompt can miss expiry warnings for up to half its retained reads, then act on a stale read or re-buy unnecessarily. The slice is by array order (oldest 16 retained, oldest first), not by urgency, so a near-expiry newer read can be dropped. This is the "observable before expiry" guarantee failing at the perception boundary.

**Fix.** In `domainObservationAlerts`, sort `adviceAlerts(...)` by `(daysToExpiry ascending, severity)` before slicing to 8; replace the single `.find()` with a bounded loop over all expired reads; publish a `droppedAdviceAlertCount` and/or one aggregated alert naming the oldest reads. Add a prompt-floor case in `providers/prompt.ts` for `advice:` deadline-bearing alerts (they already carry `deadlineDay`).

---

## F2 — MEDIUM: an expired advice read produces two different stale alerts

**Where.** `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` lines 3046–3054 emits `advice:stale:<id>` (via `infoNotExpired`), and lines 3056–3078 emit `advice:<read.id>:expiry` (via `adviceAlerts`, whose filter `expiry - now <= 2` includes expired reads with negative `daysToExpiry`). The two ids differ, so `mergeAlertsById` (`observe.ts` line 4679) and `selectPromptAlerts#uniqueBy` do not dedupe them.

**Contract contradicted.** `lat.md/tools.md#Observations`: "an already-expired read stays the single stale alert instead of a pre-expiry duplicate."

**Why it matters.** The agent sees two contradictory warnings for one read ("expired N days ago" and "expired on day …; re-buy"), consuming the limited alert budget that F1 already constrains. Observable staleness is duplicated rather than precise.

**Fix.** Emit exactly one alert per expired read: skip expired reads in `adviceAlerts` when `domainObservationAlerts` has already emitted `advice:stale:<id>` (or drop the separate `.find()` block and let `adviceAlerts` own expired reads with a single high-severity row). Reuse `infoNotExpired` in `adviceAlerts` (see F7) so the two paths cannot disagree.

---

## F3 — LOW: imagery status publishes advice for already-expired orders

**Where.** `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` (`get_imagery_status`, lines 88–95) maps every order through `imageryAdvice(order)`; `src/farmbench/engine/imagery.ts#imageryAdvice` takes no clock and never calls `imageryFresh`.

**Live-caller chain.** `get_imagery_status` → `imageryAdvice(order)` (unconditional) while `applyImageryPrescription` (imagery.ts lines 273–283) → `imageryFresh` → `infoNotExpired` refuses the same order with `PRECONDITION_FAILED` / `enablingTool: 'order_imagery'`.

**Why it matters.** The readout shows irrigation/nitrogen advice for a stale reading that the settlement gate would reject — a perception/settlement contradiction.

**Fix.** Pass `today` into the row projection; when `imageryFresh(order, today)` is false, return `advice: null` with `stale: true` and `enablingTool: 'order_imagery'` (the `fresh` boolean is already computed on line 93).

---

## F4 — LOW: delivered-signal read-clock expiry can precede its decision-clock expiry

**Where.** `src/farmbench/tools/registry/info-advice.ts` line 614 sets `expiresAt = addInfoDays(current, ADVICE_FRESHNESS_DAYS)` (= 3, line 71) and passes it as `readExpiresAt`. `src/farmbench/engine/market-advice.ts#makePendingAdviceRequest` lines 328–329 set `dueAt = current + lagDays` (up to 3) and `expiresYearIndex/expiresDay = dueAt + 3`; `advanceAdviceNight` line 402–408 publishes both `expiresAt: readExpiresAt` and `signalExpiry: dueAt + 3`.

**Live-caller chain.** `get_advice` (lag-3 source) → `makePendingAdviceRequest` → `advanceAdviceNight` → `deliveredSignals[signalRef]` → `get_advice signalRef` response / `adviceSaleDecision` (`sell_spot`, work-order gate).

**Why it matters.** At delivery the response carries `expiresAt` (read clock = `dueAt`, already lapsed) beside `signalExpiry` (decision clock = `dueAt + 3`, live). The gate itself correctly uses `adviceSignalFresh` on `expiresYearIndex/expiresDay`, so the *decision* is right, but the agent can wrongly conclude the freshly delivered signal is expired.

**Fix.** Derive the delivered signal's `expiresAt` from `dueAt` (i.e. ignore `readExpiresAt` on delivery) or label the two clocks explicitly as `readExpiresAt` vs `signalExpiry` in the `signalRef` response, with `decisionUsable`/`decisionClock` pointing at `signalExpiry`.

---

## F5 — LOW: `offsetInfoDays` is a display-only dating primitive

**Where.** `src/farmbench/engine/info-state.ts#offsetInfoDays` (lines 348–357). Its only production caller is `src/farmbench/tools/registry/info-advice.ts` line 613 (`provisionalLabelDay = offsetInfoDays(current, -lagDays)`), published as a display field at line 754.

**Why it matters.** Not a functional defect, but the docs present it as the signed-offset authority "used when signals are dated relative to the current phase" (`lat.md/information-programs.md#Information dating`). In practice pending signals are dated by `addInfoDays(current, lagDays)` in `market-advice.ts#makePendingAdviceRequest`; `offsetInfoDays` never reaches a gate or settlement. A published helper with no decision role is recorded per the prompt's rule.

**Fix.** Either route signal backdating through `offsetInfoDays` so it is a real dating authority with a consumer, or reclassify it in `information-programs.md` as a display/backdate helper (as `provisionalLabelDay` already implies) and stop describing it as the phase-relative dating primitive.

---

## F6 — LOW: imagery pre-expiry alerts have no deadline row and low severity, so a sleep window can skip them

**Where.** `src/farmbench/engine/imagery.ts#ImageryAlert` / `imageryAlerts` (lines 348–381): `severity: days < 0 ? 'medium' : 'low'`, carries `daysToExpiry` but no `deadlineDay`. It is fanned into `observe-views.ts` line 5055 and `buildObservation` line 4680 with no mapping adding `deadlineDay` (the fan-in mapping at lines 5091–5102 only infers `enablingTool`). `src/farmbench/providers/prompt.ts` drops alerts beyond `MAX_PROMPT_ALERTS = 25`; the deadline floor (lines 718–724) only rescues alerts with `deadlineDay !== undefined`. `lat.md/crops.md` sets `IMAGERY_EXPIRY_WARNING_DAYS = 2` against a 7–14-day revisit.

**Why it matters.** A busy day can push the low-severity imagery alert past the 25-alert prompt cap with no deadline-floor rescue; a multi-day `sleep` can cross the entire 2-day window without an observable pre-expiry warning. Refresh still works when `get_imagery_status` is called, but the proactive flag can be missed.

**Fix.** Add `deadlineDay: expiry.day` to `ImageryAlert` and raise severity to `high` at `daysToExpiry <= 1`; emit imagery expiry as a `DeadlineObservation` in `namedDeadlines` so multi-day wake logic sees it; or widen the warning to a fraction of the product's revisit period.

---

## F7 — LOW: `adviceAlerts` re-derives freshness arithmetic instead of reusing `infoNotExpired`

**Where.** `src/farmbench/engine/info-state.ts#adviceAlerts` lines 280–286 compute `now = current.yearIndex*365 + current.day` and `expiry - now <= ADVICE_FRESHNESS_WARNING_DAYS` directly, while `infoNotExpired` (same file, lines 337–345) is the shared inclusive authority used by `activeAdviceReads`, imagery, sensors, subscriptions and consultations.

**Contract contradicted.** `lat.md/information-programs.md#Information dating`: "Sensors, subscriptions, consultations and advice reads all reuse this staleness predicate, so a freshness bug is fixed in one place."

**Why it matters.** Currently equivalent (both inclusive), but a future change to the expiry rule would desync alerts from gates — the exact class of bug the shared predicate is meant to prevent. It also underpins F2's duplicate: `adviceAlerts` cannot tell "expired" from "expiring soon" through the shared predicate.

**Fix.** Have `adviceAlerts` classify each read via `infoNotExpired({expiresYearIndex, expiresDay}, current)` and compute `daysToExpiry` separately; branch on that boolean rather than on the raw arithmetic.

---

## Resolved since prior audit

The prior report in this folder (five findings, dated 2026-12-16) was treated as a historical lead. **None of its findings were resolved in this checkout** — each was re-verified against current source and is re-reported above:

- prior F1 → this **F1** (`observe-alerts.ts` still `.slice(0, 8)`).
- prior F2 → this **F3** (`imagery.ts` row projection still calls `imageryAdvice` unconditionally).
- prior F3 → this **F4** (`market-advice.ts` still publishes both clocks).
- prior F4 → this **F5** (`offsetInfoDays` still only `provisionalLabelDay`).
- prior F5 → this **F6** (imagery alerts still have no `deadlineDay`).

Two additional findings were identified in this pass: **F2** (duplicate expired-advice alerts) and **F7** (freshness-arithmetic duplication).
