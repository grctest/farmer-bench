# 75 Stage 7 — Cost, profit, and repeatability

Verdict: **Not verifiable** (economics); technically repeatable with defects (source-traced).

| Flow | Cash/ledger | NAV | File:symbol |
|---|---|---|---|
| Buy mineral lot | purchase posts cash→inventory (input market, outside persona trace) | inventory lot value in NAV (`scoring.ts:565-569`) | catalog `feed.json:69,85` (mineral-mix/sheep-mineral exist) |
| Clean dose | lot kg/value debited, **no ledger consumption entry** (MN-04); chore overtime only after per-phase cap | inventory bucket falls; ledger inventory stale; herd value unchanged except health→NAV condition bucket via opening-baseline delta | `followups:662-806`; `scoring.ts:464-472` |
| Copper dose | vet `5000+750×head` cash credit (can go negative, unchecked); deaths reduce head/value pro-rata | livestock bucket down (head/value), health ratio down | `followups:703-722`; `nutrition:772-804` |
| Second cycle | reserve depletes Night at daily need; re-supplement identical path; copper stamps keyed per lot∷day, ≤16 retained (`MAX_COPPER_DOSE_STAMPS`) | repeatable until lot/cash exhausted | `applyMineralTick:134-166`; `nutrition:890-896,955-957` |

No fixed-seed persona run was performed; the generic reference driver (committed-artifact, unprofitable seeds 1–3) does not exercise this strategy. A second dosing cycle is mechanically available (new lot or remaining lot, flags re-derive Nightly) subject to MN-02 double-dose if both minerals and feed paths are used on the same lot/day.
