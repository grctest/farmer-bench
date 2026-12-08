# Root causes and themes

About 3,400 clean finding sections reduce to seven root causes. Counts below are keyword-clustered
over Critical/High/Medium findings and overlap (a finding can belong to more than one theme); use
them for direction, not as exact totals.

| Root cause | Findings (C/H/M) | Evidence |
|---|---|---|
| RC1 Observation without enablement | 368 (9/68/291) | `enablingTool` appears in 72 entities; notice/deadline/opportunity gaps |
| RC2 Storage and quality do not cascade | 315 (7/74/234) | storage quality, aeration, moisture, spoilage across outlets |
| RC3 Caller trust at internal boundaries | 310 (1/79/230) | `ignoredArgs`, caller-supplied price/rate, casts |
| RC4 Capacity and scheduler coupling | 274 (11/63/200) | work orders, shared capacity, night passes, labour |
| RC5 Fragmented price/grade authority | 228 (8/53/167) | `settledLotPriceCents`, outlet multipliers, grade haircuts |
| RC6 Settlement not exactly-once | 224 (13/66/145) | mints, duplicate markers, re-casing, missing reversals |
| RC7 NAV and valuation inconsistency | 176 (10/49/117) | market marks, liabilities, double counting |
| RC8 Invariant and harness-fault leakage | 90 (9/23/58) | `TypeError`, invariant throws, invalid persisted state |
| RC9 Energy lifecycle incomplete | 82 (1/25/56) | meter, floor/export, decommission, contract settlement |
| RC10 Land finance lifecycle incomplete | 21 (4/5/12) | term loan never registered/amortized/retired |

## Narrative

**RC6 (money) and RC8 (crashes) are the two that must be closed first**, because they can invalidate
everything measured after them. RC1, RC3 and RC5 are the biggest by volume and share a common
shape: a value is computed in more than one place, or an action silently ignores an input, so the
agent cannot tell what actually happened.

RC2 and RC4 are "realism" root causes: mechanics exist, but the consequence chain (quality loss,
capacity contention) is not carried through to settlement.

RC7, RC9 and RC10 are lifecycle causes: an asset is created, but its liability, depreciation, or
settlement counterpart is not created with it.

## Design principle that would prevent most of them

Every datum should have exactly one authority, and every state transition that creates an asset
should create its full lifecycle (cost, liability, once-key, observation, settlement) in the same
place. Most findings are a violation of one of those two rules.
