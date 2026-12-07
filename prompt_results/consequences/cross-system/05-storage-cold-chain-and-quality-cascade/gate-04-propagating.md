# Gate 04 — Propagating

Degradation reaches coupled entities through persisted ids, not prose.

- **Co-stored lots:** `applyCoStoredRiskIndexesNight` (`drying.ts:1192-1244`) groups lots by
  `storageStructureId`, sorts mates' risk descending, caps at `MAX_CO_STORED_MATE_RISK_INDEXES`,
  and is called every Night at `market-system.ts:629`. Isolation removes the uplift.
- **Bin/dryer:** the same structure id drives prep multiplier and failed-storage factor
  (`market-system.ts:518-528`).
- **Sale outlets:** `effectiveGradeForLot` is consumed by spot (`markets.ts:785`), direct/
  channel (`market-channels.ts:146`), logistics/elevator (`logistics.ts:1693`) and the spot tool
  (`markets-tool-sell-spot.ts:573`).
- **Elevator ticket:** `elevatorSettlementTicketId` is derived from settlement state
  (`elevator.ts:1252`) and used at `logistics.ts:1403`.
- **Herd/ration:** forage price factor and milk lot fields ride the herd/lot ids.

Verdict: **pass** (source-verified coupling). No cross-entity runtime probe was authorized.
