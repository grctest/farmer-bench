# 74 Stage 3 — Arrival discipline

Verdict: **Partially functional** (source-verified). Early sale is blocked state-derived at every outlet, and the recovery path (wait, then issue certificate) works in source — but the dedicated standstill read denies the block exists (MV-03).

| Step | Tool/schema | Handler/engine | Mutation | Observation | File:symbol | Verdict |
|---|---|---|---|---|---|---|
| Buy/introduce | `buy_livestock {species, head,...}` | `buyLivestock` appends `purchase` movement (no certificateId), sets `purchaseOnFile{year,day}` via append | head/value, starter reserves, purchase row retained earliest | `get_livestock_movements`, herd status count | `registry-livestock-sales.ts:2022-2134`; `livestock-movements.ts:178-192` | Source-verified |
| Early sale attempt | all outlets (prompt 73 stage 4) | `livestockSaleGate` arrival leg **before** certificate leg | none on block | `STANDSTILL_BLOCK + daysRemaining`, enabling `standstill_status` (misnomer, MV-03) | `livestock-sale-gate.ts:456-470,627-637`; `livestock-husbandry.ts#arrivalStandstill` (~1394-1440, 6 days) | Blocked correctly |
| Certificate during standstill | `action=movement` | `issueMovementCertificate` treats arrival-blocked as standstill → refuses (except HPAI `unreported` evasion, priced) | none on refuse | `STANDSTILL_BLOCK` | `livestock-movements.ts:258-330` | Correct order |
| Release path | wait ≥6 days → `action=movement` → sale | clock-ordinal comparison, no tool clears it | transfer row with certificate, then gate passes cert leg | observation arrival alert clears; status tool never showed it | `certificateForHerd:423-462` | Works, discoverability poor |

Notes: `arrivalStandstill` reads purchase rows/`purchaseOnFile` from persisted movements, earliest purchase retained across cap rolls (`appendHerdMovement:162-177`) — sound except MV-01's 257-row invariant breach. Herds with no purchase (native/opening/born) are self-certifying via `CERT-NATIVE-<herd>` (`certificateForHerd:429-434`), so certificate law applies only after a recorded purchase — by design, but it means the movement-certificate persona has nothing to do for opening stock until it buys. Caller `purchaseOnFile/certificateOnFile/clearStandstill` style flags are in `IGNORED_MOVEMENT_CLEAR_FLAGS` and never honoured.
