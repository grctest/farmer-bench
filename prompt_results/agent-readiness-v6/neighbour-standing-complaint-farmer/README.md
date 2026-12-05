# 112 — Neighbour-standing complaint farmer (audit)

## Index

- `stage-1-risk.md` — drift risk derivation and booking/completion gates
- `stage-2-complaint.md` — one complaint, one standing debit
- `stage-3-sale-block.md` — neighbour/co-op sale gates (`neighbourSaleBlock`)
- `stage-4-donation.md` — food-bank lot disposal and standing
- `stage-5-recovery.md` — mitigation, restoration, second season
- `findings-and-fixes.md` — ranked findings, exact fixes, proposed +/- regressions
- `verification.md` — read list, grep/symbol checks, arithmetic, limits

## Persona recorded (prompt §2)

- Seed: `7919` (fixed audit seed; not seed 1, no profitability assumed)
- Ruleset: single mode only (`README.md:13` — no `--ruleset` flag)
- Opening: standard session opening (`buildStartingState`/`createSession`)
- Horizon: 365 days plus year-boundary persistence checks
- Runtime: **NOT re-probed** (no tests/scripts/providers per operator HARD limits).
  Every material claim is labelled **source-verified**, **source-derived
  arithmetic**, or **not re-probed**. No dispatcher success is claimed.

## Verdict (technical and economical kept separate)

**Technical verdict: PARTIALLY FUNCTIONAL — core loop live, repeatability gate fails.**
Risk → complaint → standing → sale-block/donation → NAV is a real, wired loop
(source-verified, stages 1–4). It fails the §3 gates at Recovery/Repeatable:
`respond_to_complaint` accepts its own `COMPLAINT_RESPONDED` notice (NSC-03) and
`share_equipment`/`return_equipment` can be cycled same-phase for fee + standing
(NSC-02). A stage is not "fully functional" while those loops exist.

**Economic verdict: FAIL / UNPROVEN for the narrow strategy.**
Legitimate standing economics are real but small: neighbour sale price
`0.95 + standing/1000` (0.95–1.05), NAV standing bucket 400c/point above neutral
50, donation NAV-neutral by design. Mitigation is cheap (≈600c restores ≈6
points ≈2,400c NAV-bucket), so honest drift avoidance + mitigation is rational;
but the two mint loops make cash/NAV unbounded by abuse, so no profitability
claim for the strategy can be made from source. Runtime profitability not probed.

## Prompt-note disposition (112 §"Current implementation notes")

- NSC-01 (prompt "still open", High): **NOT REPRODUCED in current source.**
  `deliver_to_coop` now passes the resolved lot:
  `neighbourSaleBlock(state, lot.productId, lot, context?.seed)`
  (`tools/registry/community.ts:572-577`). Same for `trade_with_neighbour`
  sell (`:973-978`) and `donate` (`:1426`). See findings doc for the pinning
  regression still proposed.
- Four named helpers all have live callers (verified by grep; see
  `verification.md`).

## Top findings

| ID | Rank | Title |
|---|---|---|
| NSC-02 | Critical | `share_equipment`/`return_equipment` same-phase loop mints fee (≈5,000c) + 5 standing per cycle, no due-day/hour cost |
| NSC-03 | High | `respond_to_complaint` matches `COMPLAINT_RESPONDED` (`startsWith('COMPLAINT_')`) → repeat standing purchase, net NAV-bucket mint |
| NSC-04 | Medium | `get_drift_risk` accepts caller `windMs`/`windDirectionDeg` overriding seeded weather, contradicting its own description |
| NSC-06 | Medium | Per-call standing farming: product donation is a flat +8 regardless of quantity (many 1-unit lots/day), neighbour trades +1/+2 per call with no daily cap |
| NSC-05 | Low | `respond_to_complaint` provider schema requires `neighbourId` while handler keys on `complaintId` |

## Gate summary (§3)

| Gate | Result (source-verified) |
|---|---|
| Exposed | Pass with NSC-05 caveat — tools registered, generated closed schemas |
| Reachable | Pass — standard opening seeds neighbours; spray/donation/sale paths reachable |
| Executed | Pass — spray completion and Night causal path file complaints once per notice id |
| Effective | Pass — standing moves prices, NAV bucket, sale safety gates |
| Observable/recoverable | Partial — NSC-04 (caller wind), NSC-05 (schema), responded notice drops `neighbourId` |
| Settled/durable | Pass — ledger/NAV/state persist; food-bank reset preserves receipts |
| Repeatable/economical | **Fail** — NSC-02, NSC-03, NSC-06 |
