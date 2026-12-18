# Stage 5 — Revenue (rates × units, caps, costs, liability, ledger)

> **Audit configuration.** `rulesetId = realism_v1` · opening scenario `standard` (`CANONICAL_OPENING_ID`) · horizon 365 days / 1,460 ticks · **seed: none executed** in this source-only audit (fixed settings fallback `'1'`). No tests, full check chain, dispatcher probe or live model provider were run.

Persona: the operator collecting custom-work pay and paying for what went wrong. Two settlement paths exist and must be compared, not assumed equal: `accept_custom_job` (`engine/custom-job-market`) and `record_ancillary_income` (`tools/registry/finance`).

## Gate verdicts

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | **Pass** | Both tools registered once. |
| Reachable | **Pass** | Both `M/A/E`; record additionally needs a posted offer and harvest work evidence. |
| Executed | **Pass** | Both post balanced ledger entries. |
| Effective | **Partial** | Revenue is real and capped, but the accept path double-charges liability, splits the cap ledger and trusts caller completion/lateness. |
| Observable / recoverable | **Partial** | Both return `gross/recorded/capped/net/liability`; only the record path publishes shared remaining caps. |
| Settled / durable | **Partial** | Once per offer id; the accept path's cap state is not shared and its liability posting can drive cash negative. |
| Repeatable / economical | **Fail** on external demand; unbounded repeats only through self-authored offers. |

## Published rates and caps (source-derived)

| Constant | Value | Symbol |
| --- | --- | --- |
| Ancillary phase cap | morning 6,000 · afternoon 9,000 · evening 4,500 · night 3,000 ¢ | `engine/ancillary-income.ts#PHASE_CAP_CENTS` (17–22) via `#phaseAncillaryCapCents` (41) |
| Season ceiling | 4,000,000 ¢ | `ancillary-income.ts#SEASON_ANCILLARY_CAP_CENTS` (29) |
| Late liability | `promised × (0.25 + 0.1 × min(daysLate, 10))` | `ancillary-income.ts#customWorkLateLiabilityCents` (148–162) |
| Standing hit (published) | failure 30; late `min(25, daysLate × 5)` | `ancillary-income.ts#customWorkStandingHit` (165–175) — **no caller in either settlement path** |
| Owner hours available | 12/day | `custom-job-market.ts#CUSTOM_JOB_OWNER_HOURS_AVAILABLE` (31), `finance.ts registry#OWNER_ANCILLARY_HOURS_AVAILABLE` (176) |

## Evidence matrix

| Concern | `accept_custom_job` | `record_ancillary_income` | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- |
| Rate × units source | Published offer (`4,000 + (index%4)×500` × `2 + (index%3)` for neighbours; arbitrary for posted `custom_offer:`). Caller `rate`/`units` are never read. | Posted offer row; caller `rateCents`/`units` echoed as ignored. | `custom-job-market.ts#publishedCustomJobOffers` (218–272); `finance.ts#publishedCustomWorkOffers` (52). | source-verified |
| Gross computation | `ancillaryIncomeCents(offFarmHours, 0, rate×units, MAX_SAFE_INTEGER)` | `ancillaryIncomeCents(units, rate, wage, MAX_SAFE_INTEGER)` | `ancillary-income.ts#ancillaryIncomeCents` (50–64). | source-verified |
| Phase cap | **Per call only** via `cappedAncillaryIncomeCents(gross, phase)`; no phase accumulator. | **Cumulative** via `extendedSystems.ancillary.recordedThisPhaseCents` and `remainingCap`. | `ancillary-income.ts#cappedAncillaryIncomeCents` (67–75). | source-verified |
| Season cap | Own `settled[]` sum (`revenueCents` per job); does not read/write `extendedSystems.ancillary`. | `extendedSystems.ancillary.incomeCents` (shared with wage-only). | `custom-job-market.ts#acceptCustomJob` (388–411); `finance.ts registry` 2998–3025. | source-verified |
| Owner-hour conflict | Unconditional per job (`customJobOwnerHours`), 12 h budget. | Only when `ownerHours` supplied or `offFarmHours > 0` (line 2903). | `custom-job-market.ts#customJobOwnerHours`; `finance.ts registry` 2900–2911. | source-verified |
| Direct costs | **None posted.** `customWorkCostCents` is not called. | Caller-declared `fuelCents/laborCents/wearCents/travelCents`, posted as debits. | `finance.ts registry` 3026–3042, 3096–3131. | source-verified |
| Late/failed liability | `min(revenue, lateLiability + (completed ? 0 : 25% × promised))`; posted as a **second cash credit** in addition to netting revenue. | `min(recorded, lateLiability)`, subtracted once inside `net = margin − liability`; no second cash leg. | `custom-job-market.ts` 412–457; `finance.ts registry` 3043–3055, 3141–3149. | source-verified |
| Ledger | Balanced: cash debit net / `custom_work` credit net; `losses` debit liability / cash credit liability. Cash delta = `revenue − 2×liability`. | Balanced: cash ± net, cost debits, `custom_work` credit recorded, `losses` debit liability. Cash delta = `net`. | `ledger.ts#postLedgerEntry`. | source-verified |
| Duplicate acceptance | `acceptedOfferIds` → `ALREADY_ACCEPTED`. | `customWorkCompletionKey(order:machine)` + ledger once key → `ALREADY_SETTLED`. | `custom-job-market.ts` 342–349; `finance.ts#customWorkCompletionKey` (229), `#isCustomWorkSettled` (237); `finance.ts registry` 2944–2987. | source-verified |
| Caller-trusted marks | `completed` (default true), `daysLate` (default 0), `hours`. | `completed`, `daysLate`, `clientId`, cost fields, `wageCentsPerHour`. | both handlers. | source-verified |
| Capped/loss-making reconciliation | Posts capped revenue and can post negative cash on liability; the zero-entry branch omits `cappedCents` (line 458–493). | Zero path returns `OK` with `cappedCents`, `netCents` and remaining caps (3056–3077). | both handlers. | source-verified |

## Complete trace

### `accept_custom_job`

1. Resolve offer → refuse `NO_OFFER` (338–341).
2. Refuse `ALREADY_ACCEPTED` (342–349).
3. Licence gate if the offer requires it (350–359).
4. `UNKNOWN_NEIGHBOUR` only when `daysLate > 0` or `completed === false` (360–374).
5. Owner-hour gate: `round(units × hoursPerUnit + offFarmHours) ≤ 12` (375–387).
6. `phase = night ? evening : clock.phase`; `seasonIncomeCents` = sum of this year's settled net revenue (388–400).
7. `gross = rate × units`; `revenue = min(phaseCap(gross), seasonRemaining)` (401–411).
8. `liability = min(revenue, lateLiability + failureCharge)`; `net = max(0, revenue − liability)` (412–420).
9. Standing: hit or credit; field effect if clean (unreachable) (421–427).
10. Ledger: cash +net, income −net; expense +liability, cash −liability (428–457).
11. Persist accepted id and settled row (458–542).

**Worked source arithmetic (source-verified, no run):** neighbour-coop offer is 5,000¢ × 4 = 20,000¢ promised. In the evening (cap 4,500): clean → `revenue = 4,500`, `liability = 0`, `net = 4,500`, cash +4,500. Late by 2 days, caller reports it → late liability = `20,000 × (0.25 + 0.2) = 9,000`, clamped to `revenue = 4,500`; `net = 0`; ledger posts cash −4,500 with no income. The operator is paid 4,500 for the work and then pays 4,500 for the lateness, but the 4,500 revenue was already withheld from cash: effective cash = −4,500 instead of 0. A second accepted offer in the same evening gets the full 4,500 again because no phase accumulator is consulted.

### `record_ancillary_income`

1. Resolve wage-only vs custom-work; custom work requires a listed offer and `completedHarvestWorkEvidence` (2870–2897).
2. Owner-hour gate (conditional), cap accumulation from `extendedSystems.ancillary`, dominance guard (2898–3025).
3. `gross = units × rate + wage`; `recorded = min(phaseCap, remainingPhase, remainingSeason)` (3019–3024).
4. `liability = min(recorded, lateLiability)`; `margin = recorded − costs`; `net = margin − liability` (3026–3055).
5. One balanced posting; cap state updated; late/failed moves reputation on `clientId` only (3078–3212).

**Worked arithmetic:** same 20,000¢ promised, evening, costs 0, late 2 days → `recorded = 4,500`, `liability = min(4,500, 9,000) = 4,500`, `net = 0`, cash delta 0. The two paths disagree by 4,500¢ on the identical outcome.

### Cap interaction

- `accept_custom_job` can repeat until its own 4,000,000¢ sum fills; a batch of many accepts in one phase is bounded only by rounds and the season sum, not the phase cap.
- `record_ancillary_income` then still has the full 4,000,000¢ because it reads a different seam.
- Total possible ancillary cash in one season: **up to ~8,000,000¢**, roughly twice the published ceiling, plus the accept path's phase-cap multiplication. This is a source-derived money-mint envelope, not a runtime claim.

## Findings

- **CH-02** (Critical) — cap split and per-call phase cap; self-authored offers.
- **CH-03** (High) — liability double-charged to cash on the accept path.
- **CH-09** (Medium) — path divergence (costs, evidence, caps, standing target).
- **CH-08** (Medium) — conditional owner-hour check on the record path.
- **CH-15** (Low) — zero-posting accept branch omits `cappedCents`.
