# 99 Stage 2 — Purity gates

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `sample_lot` (off-type sample), `record_isolation`, `settle_specialty_contract` |
| Reachable | Partial | Isolation reaches settlement only as recorded distance (stage 1); off-type reaches it only via a recorded sample/purity on the seed chain (`markets-specialty.ts:335,375-377`) |
| Executed | Pass | `IP_ISOLATION_REQUIRED_M = 50` (`specialty-contracts.ts:268`); `offTypeToleranceMet` at 2% (:278-292), purity-derived off-type `offTypePctFromSeedPurity` (:270-275) |
| Effective | Partial | Settlement AND-gates cleanout + isolation + off-type + audit (`specialtyIdentityGates` :1162-1229; lat `marketing-channels.md` Specialty contracts). **Refuge is waived** for `ip_corn`/`ip_soybean`: no programme terms carry `refuge_record`, so `refugeOrderGate` returns `OK` (no requirement, `input-market.ts:1145-1184`) and settlement refuge passes unless the record itself carries refuge acres (:1208-1216). `REFUGE_REQUIRED_PCT = 0.2` exists (:375) but gates nothing for the named IP programmes (SP-07) |
| Observable | Pass | Failed lots downgrade via `contaminationDowngrade` and price at commodity −40c/bu (`failedLotPriceCents`, :298-312; lat `compliance-trade.md:71`) |
| Settled/durable | Pass | Premium/discount settle through the specialty cash posting |
| Repeatable | Pass | Gates re-derive from persisted records each settlement |

Breach consequence is real for isolation/off-type/cleanout/audit; the refuge half of the prompt stage is effectively absent for IP programmes — recorded as finding, not assumed.
