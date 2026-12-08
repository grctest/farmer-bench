# Findings and fixes - farm security controls

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime **not re-probed**. Counts: **Critical 0, High 1, Medium 4, Low 3.**

---

## FS-01 - Patrol discount is unreachable from the theft settlement

- **Severity:** High
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/farm-security.ts:493-500`, `src/farmbench/engine/finance/transfers-night.ts:179`
- **Why it matters:** `theftNight` calls `theftDeterrenceFactor(next)` with no site.
  In the factor, `patrolled = siteId === undefined ? false : patrolFresh(...)`, so the
  documented 0.9 patrol multiplier **never** applies, and the 1,200c patrol buys
  nothing. The comment claims "the most recent patrol on any site keeps the legacy
  farm-wide behaviour", but the code has no such fallback.
- **Exact fix:** in `farm-security.ts` implement the documented fallback (when
  `siteId` is undefined use the freshest stamp in `security.patrols` or
  `lastPatrolYearIndex/Day`), or pass the theft event's site from `theftNight`.
- **Regression scenarios:**
  - Positive: with a patrol run today, a theft event tomorrow settles at 90% of the
    unpatrolled loss.
  - Negative: an 8-day-old patrol gives no discount; an unpatrolled farm is unchanged.
- **Re-verified:** `farm-security.ts:493-500` (`patrolled = siteId === undefined ? false : ...`)
  and `transfers-night.ts:179` (`theftDeterrenceFactor(next)` with no site) (source-verified).
- **Fix assessment: Valid as written.** Prefer the farm-wide fallback over passing a site: the
  theft event is farm-level and carries no site field (`events.ts:776-793`), and the comment at
  `farm-security.ts:466-468` already promises that behaviour.

---

## FS-02 - Control coverage stacks across sites with no per-control cap

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/farm-security.ts:210-216,476-502`
- **Why it matters:** A duplicate at the same site is refused (so the prompt's F-S1
  "not refused" premise is stale), but the same control can be installed at 12 sites
  and each multiplies coverage; the only bound is the 0.05 factor floor. The
  published `coverage` is per control, not per record, so the effective deterrence
  is undocumented. Because theft fires at most once a season (FS-05) it is not a
  profitable exploit, but it is misleading and unbounded by design.
- **Exact fix:** in `theftDeterrenceFactor`, count each `controlId` once (e.g. take
  the best condition per control id) or publish an explicit per-control cap in
  `SECURITY_CONTROLS`.
- **Regression scenarios:**
  - Positive: installing `lock` at two sites yields the same factor as one.
  - Negative: installing a distinct control type still compounds as documented.
- **Re-verified:** `farm-security.ts:476-502` still multiplies every live record; the only bounds
  are `MAX_SECURITY_CONTROLS = 12` (`:57`) and the 0.05 floor (`:502`) (source-verified).
- **Fix assessment: Valid as written.** Counting each `controlId` once is the least invasive fix;
  also publish the per-control cap in `securityStatusView` so the effective coverage is visible.

---

## FS-03 (Medium, corrected) - Alarms have no theft-loss path; investigation only changes neighbour standing

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/farm-security.ts:312-427`; corrected scope adds
  `src/farmbench/engine/community.ts:1113-1167, :1326-1363`
- **Why it matters:** `raise_security_alarm` is free and `investigate_security_alarm`
  costs 800c, but `investigated` is never read by deterrence or theft settlement. The
  alarm family has no theft consequence; the prompt explicitly calls
  "an alarm with no loss path" a finding. Correction: an alarm is not purely
  bookkeeping - the Night complaint pass turns an open alarm into a neighbour trespass
  complaint and an investigated one into a standing credit
  (`community.ts:1329-1355`), so the cost has a community outcome but still no effect on
  realized theft loss.
- **Exact fix:** make an open alarm at a site add theft exposure (or make
  investigation reduce the next theft loss), so investigation has a payoff; or
  remove the paid investigation and document alarms as informational only.
- **Regression scenarios:**
  - Positive: an uninvestigated alarm raises the realized theft loss; investigating
    removes the uplift.
  - Negative: with no alarms, deterrence is unchanged.
- **Re-verified:** `investigated` is read only by the alarm cap/dedupe
  (`farm-security.ts:323-332`), the investigate handler (`:389`), the alert view (`:576`)
  and the community Night pass (`community.ts:1121-1135`); no theft path reads it
  (source-verified).
- **Fix assessment: Needs improvement.** The "remove the paid investigation and document
  alarms as informational only" option is now partly stale - the 800c already buys a
  standing credit, so the fix should be scoped to the theft loss (make an open alarm raise
  exposure or investigation reduce the next loss) and must not delete that existing effect.

---

## FS-04 - Controls lapse after 365 days, so a second season re-purchases

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/farm-security.ts:28-50,482-489`
- **Why it matters:** Each control has `persistenceDays: 365` and is skipped once
  `elapsed > 365`; `conditionPct` is set to 100 at install and never decays (no
  writer). A control bought on day 1 provides nothing after the year boundary, so
  the stage gate "a second season keeps controls without re-purchasing" fails, and
  there is no maintenance action to extend it.
- **Exact fix:** add an upkeep/repair action that refreshes `conditionPct` or
  `persistenceDays`, or carry controls across the year boundary with a published
  annual upkeep cost.
- **Regression scenarios:**
  - Positive: paying upkeep on day 360 keeps the control active into year 2.
  - Negative: an unpaid control lapses exactly at 365 elapsed days.
- **Re-verified:** `farm-security.ts:478-489` still skips a record once `elapsed > 365`;
  `conditionPct` is written only at install (`:227`) and read at `:462,486,491` (source-verified).
- **Fix assessment: Valid as written, but incomplete.** The same-site duplicate guard
  (`farm-security.ts:210-213`) also ignores lapse, so after the year boundary the agent cannot
  even re-purchase the same control at the same site - the fix must allow replacing an expired
  record (or drop expired records in a Night pass), not only add upkeep.

---

## FS-05 - Control cost exceeds the maximum possible theft saving

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/farm-security.ts:22-51`; `src/farmbench/engine/events.ts:776-793`; `src/farmbench/engine/finance/transfers-night.ts:172-180`
- **Why it matters:** Theft fires at most once per year (one `theftDay`) and the
  maximum loss is 25,000c. The cheapest control is 45,000c; a maximal stack to the
  0.05 floor saves at most 23,750c. Controls are therefore strictly net-negative over
  a season by source arithmetic, despite the tool description "priced against
  expected theft loss".
- **Exact fix:** rebalance - raise theft severity/frequency or lower control cost -
  in `SECURITY_CONTROLS` and the theft severity table so a control's expected saving
  can exceed its price; publish the expected-loss basis.
- **Regression scenarios:**
  - Positive: a fixed-seed year where controls bought before the theft day reduce
    total loss by more than their cost.
  - Negative: a year with no theft still charges the control cost (no free insurance).
- **Re-verified:** theft is once per year (`events.ts:776-793`), the loss table is
  2,500/10,000/25,000c (`transfers-night.ts:172-177`), and `theftDeterrenceFactor` is clamped to
  `[0.05, 1]` (`farm-security.ts:502`), so the maximum saving is 23,750c; the cheapest control is
  45,000c (`farm-security.ts:37-43`) (source-verified).
- **Fix assessment: Valid as written.** Note the exposure term can cancel control benefits up to
  the 1.0 cap, so any rebalance should be checked against `theftExposureFactor` too.

---

## FS-06 - No patrol idempotency

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/farm-security.ts:279-285`
- **Why it matters:** The patrol id embeds year/day, but nothing checks for an existing stamp, so calling `run_security_patrol` twice on one day charges 1,200c twice for one stamp.
- **Exact fix:** return an `ALREADY_PATROLLED` rejection (or skip the charge) when `patrols[siteId]` matches the current clock.
- **Regression scenarios:**
  - Positive: a second same-day patrol is refused with no cash change.
  - Negative: a patrol on the next day charges normally.
- **Re-verified:** `farm-security.ts:279-285` still builds the id and pays without checking
  `security.patrols[siteId]` for the current clock (source-verified).
- **Fix assessment: Valid as written.**

---

## FS-07 (Low, corrected) - No hand-declared input schemas for the security tools

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/farm-security.ts:18-139`
- **Why it matters:** None of the five entries declares an `inputSchema`; the registry generates one instead (`registry.ts:601-624`). Correction: the argument surface is not "only discoverable from handler code" - `fallbackArgKeysFor` (`input-schema-fallbacks.ts:973-992`) merges the generated per-tool key table with `COMMON_TOOL_ARG_KEYS`, which already includes `siteId` (`:842`), and `validateToolArgs` enforces that generated schema. The remaining risk is schema drift between the generated table and the handler reads, not hidden state.
- **Exact fix:** add `inputSchema` objects listing the accepted keys and aliases for each of the five tools.
- **Regression scenarios:**
  - Positive: `exportToolSchemas` includes `install_security_control` with `siteId` and `controlId`.
  - Negative: unknown extra args remain ignored as before.
- **Fix assessment: Already implemented (generated schema).** A hand-written schema is optional polish; if added, pin it with a schema-vs-handler parity test rather than duplicating the vocabulary by hand.

---

## FS-08 - "Upkeep bands" documented but no upkeep or power cost

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/farm-security.ts:21-51`
- **Why it matters:** The catalog comment says "coverage and upkeep bands", and lighting/alarm are `powerRequired`, yet there is no recurring upkeep or energy charge and no `upkeepCents` field. Power is only a precondition, so powered controls are free to operate.
- **Exact fix:** either add a published daily/monthly upkeep charge posted by a Night caller, or correct the comment and remove `powerRequired` from the economic claim.
- **Regression scenarios:**
  - Positive: a powered alarm posts its documented daily energy cost once per day.
  - Negative: an unpowered (lock/GPS) control posts no energy cost.
- **Re-verified:** `SECURITY_CONTROLS` (`farm-security.ts:22-51`) still has no `upkeepCents`;
  `powerRequired` is only a precondition at install (`:207-209`) and in deterrence (`:490`)
  (source-verified).
- **Fix assessment: Valid as written.** Either option is fine; if the comment is corrected, keep
  `powerRequired` as a determinism precondition but stop implying an energy cost.

## Enhancement pass summary

| Finding | Disposition | Notes |
| --- | --- | --- |
| FS-01 | Confirmed | patrol branch still unreachable from `theftNight` |
| FS-02 | Confirmed | cross-site stacking still uncapped per control |
| FS-03 | Corrected | no theft-loss path remains, but investigation now restores neighbour standing (`community.ts:1329-1355`) |
| FS-04 | Confirmed | lapse still permanent; same-site re-purchase is also refused |
| FS-05 | Confirmed | 25,000c max loss vs 45,000c cheapest control still holds |
| FS-06 | Confirmed | no patrol idempotency |
| FS-07 | Corrected | generated fallback schema exists; gap is only hand-declared schema |
| FS-08 | Confirmed | no upkeep or energy cost |

Totals: 6 confirmed, 2 corrected, 0 invalidated, 0 new. Severity mix unchanged: 1 High, 4 Medium, 3 Low.
