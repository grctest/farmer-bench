# 87 Stage 6 — Emergencies

Gate: **Partial** (source-verified). Public tools are effective; the Night auto-resolver exists (H-01 evolved) but is ineffective.

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Reserve tool | `set_labour_reserve` labor M/A/E: onCallHead ≤10, bond safe-int ≥0, bond≤cash check; **no ledger posting** — bond is a state field gated by cash, not escrowed cash | `labor.ts:1515-1578`; `labour-management.ts:204-226` |
| Public resolver | `resolve_night_emergency` M/A/E: kind enum (night_calving 3h, burst_pipe 4h, cooler_failure 2h); covered⇒ledger overtime 1.5× wage, bond decremented; uncovered⇒stock removal (calving, with same-day cover halving), dumped-milk loss entries (cooler), repair bill path (burst) | `labor.ts:1579-1790+`; `labour-management.ts:186-326` |
| Caller-trusted terms | public tool accepts caller `wageCentsPerHour` (default 2000) and `hoursNeeded` (any finite >0) — cost is caller-set within bond | ibid. 1599-1631 |
| Night caller | `resolvePersistedNightEmergencies` in `runNightDomainPasses` (live, incl. owner-only path): triggers burst_pipe/cooler_failure only, requires `labourReserve!==undefined`, **night_calving never triggered** | `labor-system.ts:762-855,932` |
| Night effectiveness | caller uses only `bondAfterCents` + notice; **discards** `costCents` ledger posting and all loss fields (stock/product/repair) — covered Night draws decrement bond field with no cash posting; uncovered Night losses never applied | ibid. 782-813 |
| Phase contract | both tools M/A/E (daytime resolution of "night" events) | ibid. |

## Trace notes — H-01 refined
Prompt note "no Night caller" is **no longer literally true** (source-verified caller at labor-system.ts:785,854). The defect moved: Night path is a notice+bond-field updater, while the effective settlement lives only in the caller-invoked M/A/E tool. An agent relying on the reserve at Night gets bond debited (covered) with no wage posting, or an uncovered notice with no loss — either way NAV/inventory don't move. → H-01 fix: share one settlement function between tool and Night caller.
Bond isolation: comp claims explicitly never draw bond (stage 5) — verified. Bond itself is not cash-escrowed; setting bond ≤ cash at set-time only. → H-08 (Low).
All source-verified; runtime not re-probed.
