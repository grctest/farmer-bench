# 75 Stage 3 — Deficiency evidence

Verdict: **Functional** (source-traced) for the writer; readout text lags it (MN-06). The prompt's post-remediation refutation of "caller-forged flags" is confirmed in current source and is **not** re-reported.

| Action | Handler | Caller input effect | Mutation | Night effect | File:symbol | Verdict |
|---|---|---|---|---|---|---|
| `manage_livestock action=set_mineral_deficiencies|set_deficiencies|record_deficiencies {deficiencyFlags?}` | `deficienciesFollowup` | raw flags read only to echo `ignoredArgs:['deficiencyFlags']` (`820-847`) | `setMineralDeficiencies(herd, deriveMineralDeficiencies(herd))` | flags drive `deficiencySeverity` Night health penalty (excl. `minerals low`) | `followups:809-852`; `livestock-nutrition.ts:241-267` | State-derived only: low cover → `minerals low`, condition<2.5 → `low condition`, health<60 → `poor health` |
| `action=assess_mineral_status` (manage_livestock) | maps to same mutating `deficienciesFollowup` (`1420`) | as above | **mutates** flags + chain-audit call | as above | `followups:1417-1420` | MN-08-adjacent naming trap (Low, in findings MN-06 bundle) |
| standalone `assess_mineral_status` | read-only (stage 1) | none | none | n/a | `w3-read-tools.ts:498-535` | Basis text stale: says caller-reported (`532`) |

Validation: `setMineralDeficiencies` dedupes/trims to 16 (`241-250`); invariant bounds flags ≤16 non-empty strings (`invariants-livestock.ts:104-109`). Flags cannot be invented or cleared by the caller on this path — clearing happens only via supplement balancing (stage 2), Night balancing consumption, or consultation ration application (`consultation.ts:973-978`, which also sets lastSupplemented — noted, out of persona scope).
