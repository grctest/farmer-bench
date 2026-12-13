# Stage 7 - Profit and repeatability

Persona reconciles safety spend against injuries, lost labour, claims, cash and NAV. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. **No 365-day run was executed** in this batch, so the economic result is *not established by a run*; the figures below are source-derived arithmetic (evidence class: source-verified arithmetic), not runtime results.

## Cash and NAV channels

| Channel | Where it posts | Sign |
| --- | --- | --- |
| Certification exam | `professional_fees`/`cash` 6,000c (`workforce.ts:1051-1067`) | cash out; no NAV asset |
| PPE purchase | `equipment`/`cash` (`labour-compliance.ts:530-538`) | cash out; stock is not scored (WS-14) |
| Filing penalties | `fines`/`cash` at filing (`labour-compliance.ts:320-339`) and at Night (`375-483`, `payroll-night.ts`) | cash out |
| Payroll | `labor`/`cash` + `insurance`/`cash` premium (`labor-payroll.ts:113-148`) | cash out |
| Workers-comp claim | `insurance`/`cash` farm share (`labor-system.ts:1050-1067`) | cash out when injured |
| Injury loss | no posting; worker unavailable 2-4 days (`workerAvailable`, `labor.ts:465-476`) | lost capacity |
| Safety incident | `professional_fees` debited, cash/AP credited (`safety.ts:164-228`) | cash or payable out |
| NAV | PPE and certs add no scored asset; machinery NAV falls with wear and rises with repair | no direct safety NAV |

## Source arithmetic (illustrative, not a run)

- **Night injury probability per worker-night** (8 h, no cert, no PPE, no fatigue): `safetyIncidentRate(false, 0.0002, 0) = 0.0002`, times heat (1 below 32 C). Over 365 nights ~ `0.07` expected incidents per worker; with 3 hands ~ `0.22`. A respirator at full coverage halves it (0.5), a cert halves it again.
- **Expected claim cost** at ~0.2 incidents/year and a 5,000c deductible is ~1,000c/year, below the 4,500c respirator or 6,000c exam; comp premium is 6% of covered payroll and is charged only when payroll is paid.
- **The stronger PPE payoff is machinery.** `ppeHazardFactor` multiplies the Night breakdown probability (`machinery-system.ts:441-442`): one respirator on a one-hand farm halves breakdown odds; a breakdown costs 2-5 days of machine downtime and a repair quote. This cross-system discount, not the injury roll, is where a PPE purchase can pay back.
- **Compliance is mandatory spend.** Never-filed obligations are charged every year (3,000-4,000c via finance, or the full compounding penalty via labour - WS-15), and spraying requires the 6,500c applicator respirator, so the "do nothing" control is not free.
- **Certification is a gate, not just a discount:** spray needs `sprayer_applicator` + WPS, long hauls need `cdl`; a hand without them cannot do the work at all.

The "protected versus unprotected" comparison therefore cannot be reduced to injury frequency: protection changes which operations are legally bindable, changes breakdown odds, and changes claim cost. Without a run neither the ordering nor a break-even is claimed.

## Repeatability

- Exams: repeatable until `MAX_CERT_ATTEMPTS` (12) with a 7-day cooldown; a passed cert is permanent and a duplicate is refused.
- PPE: one-time purchase, permanent stock (WS-02); repeated purchases add inert units above headcount.
- Filings: three per year, 30-record cap (`MAX_LABOUR_FILINGS`) gives roughly ten years of headroom.
- Injuries: recover after 2-4 nights (`labor-system.ts:727-742`); comp claims post once per injury.
- Bin entries: 40-record cap, with the dust loss deterministic per entry.
- Guard paths: `INSUFFICIENT_FUNDS`, `ALREADY_CONTAINED`, `CERT_RETRY_COOLDOWN`, `RECORD_CAP_EXCEEDED`, `PREREQUISITE`, `OPERATOR_EXHAUSTED` all fail without partial writes.

## Ruleset split: `standard` vs `realism_v1`

The certification, PPE, injury, bin-entry, filing and comp paths contain no ruleset branch. The `realism_v1`-weighted differences are the machinery-side ones this persona touches indirectly: deferred-upkeep debt feeds the neglect uplift (`machinery-system.ts:446-449,2379-2383`) only where that debt is settled, and `get_upkeep` is a reserve proxy in `standard` (`lat.md/machinery-labor.md:75`). Owner-work hours settle through the same Night wellbeing advance in both.

## Verdict

- **Technical support: Partially functional** (see README).
- **Economic result: Not established.** Source arithmetic shows the safety spend is driven by compliance gates and a machinery-breakdown discount more than by injury frequency, but no fixed-seed 365-day run was executed to measure it.
