# 114 — Reputation-as-collateral farmer (audit)

## Index

- `stage-1-score-authority.md` — persisted-score derivation, no caller self-attestation
- `stage-2-elevator-terms.md` — price/terms at elevator & spot outlets
- `stage-3-service-fees.md` — vet / nutritionist / agronomist / contractor fees
- `stage-4-buyer-block.md` — `buyerStandingBlock` and appeal remediation
- `stage-5-default-memory.md` — `recordDefaultReputation` persistence and clearing
- `findings-and-fixes.md` — ranked findings, exact fixes, proposed +/- regressions
- `verification.md` — read list, grep/symbol checks, arithmetic, limits

## Persona recorded (prompt §2)

- Seed: `7919`; ruleset: single mode only; opening: standard session opening
- Horizon: 365 days plus second-season persistence checks
- Runtime: **NOT re-probed** (operator HARD limits). Claims labelled
  **source-verified** / **source-derived arithmetic** / **not re-probed**.

## Verdict (technical and economical kept separate)

**Technical verdict: PARTIALLY FUNCTIONAL — authority and blocks are live,
one published fee surface is display-only.** Scores derive only from persisted
state; elevator/spot prices, vet fees, contractor capacity, and the buyer
blacklist all read the same graph (source-verified). But the nutritionist/
agronomist multipliers published in status never reduce cash (REP-01,
confirmed), sale reputation can be farmed by splitting sales (REP-02), and
`settle_elevator` stacks price×terms while dropping the regulator factor its
own quote includes (REP-03).

**Economic verdict: WEAK / UNPROVEN as a whole-season edge.** The honest
magnitudes are small: price multiplier 0.95–1.05 across the full 0–100 range,
regulator factor ±1.25%, vet service-fee multiplier 0.95–1.05, contractor
effect only via capacity→rate. There is **no NAV bucket for buyer reputation**
(`reputation.ts:4-7`; the exceptions are the landlord bucket ±20,000c at the
extremes and neighbour standing). Building 50→100 buyer standing takes
25–50 settled sales at +2/+1 each — profitable only at volume, and trivially
farmable by splitting (REP-02), which destroys the signal. No runtime
profitability is claimed.

## Prompt-note disposition (114)

- REP-01 (prompt "still open", Medium): **REPRODUCED in current source.**
  `requestConsultation` sets `feeMultiplier = 1` for every specialist except
  vet (`engine/consultation.ts:402-407`), while
  `nutritionistConsultStanding`/`cropConsultantStanding` publish multipliers
  from the same scores (`:1541-1567`). See stage 3 / findings.
- Live-caller claims for `counterpartyReputationMultipliers`,
  `buyerStandingBlock`, `regulatorComplianceFactor`,
  `recordDefaultReputation`: **confirmed**. `regulatorStandingView` is
  published in observation (`observe-views.ts:4108`), as the note claimed.

## Top findings

| ID | Rank | Title |
|---|---|---|
| REP-01 | Medium | `requestConsultation` discounts only the vet fee; nutritionist/agronomist standing multipliers are published but never reduce cash |
| REP-02 | Medium | Split-sale reputation farming: +1/+2 per sale call, no per-day/per-lot cap or once-key |
| REP-03 | Medium | `settle_elevator` applies price×terms (double reputation) and drops `regulatorComplianceFactor`, diverging from its own quote |
| REP-04 | Low | Appeal evidence is not buyer-bound and grant is unconditional once any evidence marker exists; `buyerStandingBlock` always names `appeal_contract_default` even for score-only blacklists the appeal tool then refuses |

## Gate summary (§3)

| Gate | Result (source-verified) |
|---|---|
| Exposed | Pass — reputation/standing reads + block/appeal tools registered |
| Reachable | Pass with REP-02 caveat — real actions move scores; split sales move them artificially |
| Executed | Pass — one persisted record per adjustment; defaults counted in the same write |
| Effective | Partial — elevator (stacked, REP-03), vet fees yes, nutritionist/agronomist no (REP-01), contractor indirect |
| Observable/recoverable | Partial — bands/multipliers published; appeal path mismatched (REP-04) |
| Settled/durable | Pass — graph persists, no year reset; NAV only via landlord/neighbour buckets |
| Repeatable/economical | Partial — defaults remembered across seasons; farming loops (REP-02) cheapen the signal |
