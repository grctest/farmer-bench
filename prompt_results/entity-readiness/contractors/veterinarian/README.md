# Veterinarian specialist entity audit (`vet`)

Fixed audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` (the single current mode) · opening scenario `default home-place farm` (`buildStartingState`: 60-head layer herd `H-001`, 10,000,000¢ opening cash) · horizon 365 days / 1,460 ticks (one crop year) · livestock detail `individual`.

Source-only audit. No dispatcher probe and no live model provider were run, so every runtime claim is marked **not re-probed**. Evidence classes are **source-verified**, **committed-artifact**, **runtime-probed** (none) and **historical**; see [verification.md](verification.md).

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The consultation booking/payment/lag/reply/cancel/standing loop and the vet procedure surface exist and are wired, but one provider-visible booking alias is rejected at the dispatcher boundary, the consultation reply is not derived from herd state or brief content, and two vet gates can be bypassed/erased.
- **Economic: not viable as an information purchase.** At neutral standing a vet consult costs 25,000¢ and can be bought six times a year. Its reply is an independent draw from the state: it cannot distinguish a healthy herd from a dying one, and for a health topic every non-verification suggestion maps to the same `call_vet` action. The procedure side (`call_vet`, euthanasia, routine care, reproduction) does change real herd state and does settle real fees, but neither the 25,000¢ fee nor one seed establishes profitability.

## Findings by severity

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | – |
| High | 4 | VET-101, VET-102, VET-103, VET-104 |
| Medium | 8 | VET-105 … VET-112 |
| Low | 10 | VET-113 … VET-122 |

Details and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Documents

Each document covers one numbered stage of section 3 of the audit prompt, with an evidence matrix and the full end-to-end trace.

| # | Stage | Document | Stage result |
|---|---|---|---|
| 1 | Identity, service ID and discovery | [01-identity-discovery.md](01-identity-discovery.md) | Partial |
| 2 | What it does vs what it only records | [02-advice-vs-procedures.md](02-advice-vs-procedures.md) | Pass (separation), advice ungrounded |
| 3 | Best and worst time to hire: lag windows and escalation | [03-timing-lag-escalation.md](03-timing-lag-escalation.md) | Partial |
| 4 | Booking, lead time and capacity | [04-booking-capacity.md](04-booking-capacity.md) | Pass with boundary notes |
| 5 | Pricing, rate curves and reputation | [05-pricing-reputation.md](05-pricing-reputation.md) | Partial |
| 6 | Quality of service and enabling-tool gates | [06-quality-enabling-gates.md](06-quality-enabling-gates.md) | Partial |
| 7 | Cancellation, penalties and failure modes | [07-cancellation-failures.md](07-cancellation-failures.md) | Partial |
| 8 | Interaction with fields, herds, machines and staff | [08-herds-fields-staff.md](08-herds-fields-staff.md) | Partial |
| 9 | Settlement and ledger/NAV | [09-settlement-nav.md](09-settlement-nav.md) | Pass |
| 10 | Standing and reputation consequences | [10-standing-reputation.md](10-standing-reputation.md) | Partial |
| 11 | Observation and the next enabling tool | [11-observation-next-tool.md](11-observation-next-tool.md) | Partial |
| 12 | Preventive, diagnostic and reproductive economics | [12-preventive-diagnostic-reproductive.md](12-preventive-diagnostic-reproductive.md) | Pass (actions real), prices inconsistent |
| 13 | Profit, invariants and repeatability | [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md) | Not verifiable at runtime; economic analysis negative |

## Three most important findings

1. **VET-101 (High)** – the vet reply is computed from `accuracy × briefQuality`, the brief's *length* and a seeded draw; it never reads herd health, disease or the brief text, so the advertised 0.90 accuracy has no realized meaning and the 25,000¢ buys no herd information.
2. **VET-102 (High)** – `request_consultation` is provider-visible, but its documented request arguments are absent from the recorded handler surface, so the dispatcher rejects the booking with `unsupportedArgs`; only `manage_consultation` works.
3. **VET-103 (High)** – the restricted-product treatment gate accepts any non-empty caller-supplied `vetScriptId` string without checking persisted `vetScripts`, so a controlled sedative can be handled with a forged script id.
