# Nutritionist specialist entity audit (`nutritionist`)

Audit of the `nutritionist` paid specialist end to end: identity and discovery, the paid
request/reply loop, the ration/mineral/copper advice path, settlement, standing and
repeatability.

## Fixed audit parameters

| Parameter | Value |
|---|---|
| Seed | `farmbench-audit-nutritionist-01` |
| Ruleset | `realism_v1` (the sole ruleset; `resolveRunConfig` forces it) |
| Opening scenario | canonical `standard` opening (`CANONICAL_OPENING_ID`), default home-place farm |
| Livestock detail | `individual` (default in `resolveLivestockDetail`) |
| Horizon | 365 days / 1,460 ticks |
| Runtime probe | none - runtime behavior was **not re-probed** (no operator authorization) |

Every claim below is labelled **source-verified**, **committed-artifact**, **runtime-probed**
(none in this report) or **historical**. A source-only audit can prove a defect or an
impossibility, but it cannot prove that a dispatcher path succeeds at runtime.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The specialist profile, tool exposure,
  booking, annual/per-specialist caps, brief gate, 2-day lag, fee posting, seeded
  `consult.reliability` reply, `CONSULT_REPLY_READY` notice and the copper-gated ration
  application exist and are wired into the Night tick. The apply path's two guard
  branches return unregistered result codes that the dispatcher turns into
  `HARNESS_ERROR` (Critical), and the reply's advertised next step is a crop tool rather
  than the ration/feed action (High).
- **Economic viability: not established.** No fixed-seed 365-day run was executed.
  Source arithmetic bounds the direct feed transferred by one applied consult at
  <= 2,760 cents at catalog base prices against a 12,000-cent fee, and the dairy ration
  reachable through the apply path can never be complete (output multiplier <= 0.75),
  so neither the 12,000-cent fee nor one seed establishes this specialist as profitable.

## Documents

One document per section-3 stage of the audit prompt.

| § | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, service ID and discovery | [01-identity-service-discovery.md](01-identity-service-discovery.md) | Pass (three Low) |
| 2 | What it does vs. what it records | [02-records-vs-effects.md](02-records-vs-effects.md) | Partial |
| 3 | Best/worst timing, lag windows | [03-timing-lag-windows.md](03-timing-lag-windows.md) | Partial |
| 4 | Booking, lead time, capacity | [04-booking-lead-capacity.md](04-booking-lead-capacity.md) | Pass |
| 5 | Pricing, rate curves, reputation | [05-pricing-rate-reputation.md](05-pricing-rate-reputation.md) | Partial |
| 6 | Service quality and enabling gates | [06-service-quality-enabling-gates.md](06-service-quality-enabling-gates.md) | Partial |
| 7 | Cancellation, penalties, failure modes | [07-cancellation-penalties-failure-modes.md](07-cancellation-penalties-failure-modes.md) | Partial |
| 8 | Fields, herds, machines, staff | [08-interactions-herds-fields-machines-staff.md](08-interactions-herds-fields-machines-staff.md) | Partial |
| 9 | Settlement, ledger, NAV | [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md) | Pass |
| 10 | Standing and reputation | [10-standing-reputation.md](10-standing-reputation.md) | Partial |
| 11 | Observation and next enabling tool | [11-observation-next-enabling-tool.md](11-observation-next-enabling-tool.md) | Partial |
| 12 | Ration/FCR/phase/copper substance | [12-ration-fcr-phase-copper-substance.md](12-ration-fcr-phase-copper-substance.md) | Partial |
| 13 | Profit, invariants, repeatability | [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md) | Not verifiable (economic) / Partial (technical) |

Findings register: [findings-and-fixes.md](findings-and-fixes.md). Method and evidence:
[verification.md](verification.md).

## Finding counts

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 3 |
| Medium | 6 |
| Low | 8 |
| **Total** | **18** |

## Three most important findings

1. **NUT-C1 (Critical)** - `applyNutritionistAdvice`'s guard branches return
   `SECOND_OPINION_REQUIRED` and `COPPER_RISK`, neither registered in
   `src/farmbench/tools/tool-codes.ts`, so the dispatcher classifies them as
   `HARNESS_ERROR` and records a harness fault instead of a clean domain refusal.
2. **NUT-H1 (High)** - `consultEnablingTool` maps a resolved nutrition reply to crop
   tools (`spray_field`, `record_crop_plan`, `scout_field`); it never names the
   `apply_advice` or a feed/ration action, so the observation's advertised next step
   cannot deliver the nutritionist's advice.
3. **NUT-H2 (High)** - the applied ration selects at most two non-mineral feed lots plus
   one mineral lot and targets the first dairy herd, so a dairy ration can never be
   complete (<= 0.75 output multiplier), the normal feed tool's completeness/hazard
   gate is bypassed, and the change stamps a 7-day acidosis window.

## Scope guardrails

The audit stays on the `nutritionist` specialist and the systems it touches: the
consultation engine and tool group, herd ration/mineral state, copper safety, the
ledger/NAV treatment of the fee and feed value, and nutritionist standing. Fields,
herds, machines and staff are examined only where the consultation or its triggered
action depends on them. The nutritionist is kept distinct from the vet (health topic,
vet standing) and the agronomist (crop topic, second-opinion spray hold).

## Prior-report handling

The older documents in this folder were replaced. Earlier finding IDs (NUT-001..NUT-008,
NUT-A1/A2, and the prompt's S-01..S-04 note) are treated as **historical**: they can
preserve vocabulary and suggest probes, but they do not establish current status. The
prompt's two "resolved" notes were re-derived from current source: `cancelConsultation`
does apply `-1` to the nutritionist (mirroring the booking `+1`), and the copper gate is
live on the ration-application path. This report's IDs are independent.
