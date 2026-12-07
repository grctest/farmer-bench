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

---

## FS-03 - Alarms have no loss path and investigation changes nothing

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/farm-security.ts:312-427`
- **Why it matters:** `raise_security_alarm` is free and `investigate_security_alarm`
  costs 800c, but `investigated` is never read by deterrence or theft settlement. The
  alarm family is bookkeeping with a cost and no outcome; the prompt explicitly calls
  "an alarm with no loss path" a finding.
- **Exact fix:** make an open alarm at a site add theft exposure (or make
  investigation reduce the next theft loss), so investigation has a payoff; or
  remove the paid investigation and document alarms as informational only.
- **Regression scenarios:**
  - Positive: an uninvestigated alarm raises the realized theft loss; investigating
    removes the uplift.
  - Negative: with no alarms, deterrence is unchanged.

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

---

## FS-07 - No exported input schemas for the security tools

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/farm-security.ts:20-137`
- **Why it matters:** None of the five entries declares an `inputSchema`; argument names (`siteId`/`site_id`, `controlId`/`control_id`, `alarmId`/`alarm_id`) are only discoverable from the handler code. This is hidden state for a provider-visible tool family.
- **Exact fix:** add `inputSchema` objects listing the accepted keys and aliases for each of the five tools.
- **Regression scenarios:**
  - Positive: `exportToolSchemas` includes `install_security_control` with `siteId` and `controlId`.
  - Negative: unknown extra args remain ignored as before.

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
