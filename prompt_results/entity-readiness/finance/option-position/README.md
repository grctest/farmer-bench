# Option position — individual-entity readiness audit (index)

## Audit frame (declared, not executed)

- **Entity:** the `option position` — purchased option with premium and exercise decision; prompt-cited anchor `optionPremiumCentsPerUnit` default volatility 20 with a catalog floor.
- **Persona:** an agent playing one 365-day season who reads terms, opens a position, honours deadlines/covenants, settles once and tracks standing.
- **Seed:** `1` (declared only); **ruleset:** `standard`; **opening scenario:** shipped standard opening market/finance state; **horizon:** 365 days / 1,460 ticks.
- **Authorization:** no dispatcher probe, `bun test`, full check chain or live provider was run. Claims are **source-verified** or **committed-artifact**; none are runtime-probed.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional (source-verified).** Premium is engine-quoted from the live close with a catalog floor and reputation spread; exercise/settlement ignore caller marks and post balanced legs; expired positions auto-settle at Night with margin calls. Gaps: caller-controlled expiry/floor inputs, a standing-factor mismatch between the position record and the ledger premium, fractional quantities misclassified as harness faults, and a stored floor field with no consumer.
- **Economics: not verifiable** source-only.

## Top findings

| ID | Severity | Summary |
|---|---|---|
| OP-01 | Medium | `open_option` accepts caller `expiresYearIndex`/`expiresDay`/`floorPriceCentsPerUnit`, letting an agent lengthen the option and set a floor. |
| OP-02 | Medium | `position.premiumCentsPerUnit` omits the standing factor while the ledger premium includes it, so reads/settlement disagree with cash. |
| OP-03 | Medium | Fractional `quantity` passes validation and yields a non-integer premium that fails the ledger integer guard as `HARNESS_ERROR`. |
| OP-04 | Low | `floorPriceCentsPerUnit` is persisted on the position but never consumed by option settlement. |
| OP-05 | Medium | No entity-specific economics/repeatability evidence. |

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | Functional |
| 2 Opening and eligibility | `stage-02-opening-and-eligibility.md` | Partially functional |
| 3 Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Partially functional |
| 4 Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Functional |
| 5 Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Functional |
| 6 Reputation and standing | `stage-06-reputation-and-standing.md` | Functional |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | Functional |
| 8 Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Partially functional |
| 9 Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | Not verifiable (economics) |

`verification.md` records exact symbol status and evidence class.
