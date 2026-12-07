# Stage 3 - Sale block

`neighbourSaleBlock` gates the relevant outlets and returns the specific enabling tool.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Block codes and `enablingTool` returned by sale handlers |
| Reachable | Pass | A held, residue-failed, expired or withdrawn lot triggers it |
| Executed | Pass | [[src/farmbench/engine/community.ts#neighbourSaleBlock]] called at `community.ts:572` (co-op), `973` (neighbour trade), `1426` (donation) |
| Effective | Pass | With the real lot, `sharedOutletLotBlock` + `gradedLotSaleGate`/`finishedGoodSaleGate` run (`422-461`); the handler returns before consuming inventory |
| Lot passed (NSC-01) | **Pass (resolved)** | `deliver_to_coop` resolves `lot` (`community.ts:503-509`) and passes it (`572-577`) |
| Specific recovery | Pass | Per-code `enablingTool` (e.g. `record_chain_audit`, `dispose_expired_finished_good`, withdrawal wait) |

## Trace

- Engine: lot-level gate only runs when `lot !== undefined` (`community.ts:422`); honey/withdrawal and traceability apply regardless (`398-412`).
- Handlers: `deliver_to_coop`, neighbour trade sell, food-bank donation.
- Persisted state: none mutated on block.
- Source symbol: [[src/farmbench/engine/community.ts#neighbourSaleBlock]]. Evidence class: **source-verified**.

The prior High NSC-01 (missing lot at `deliver_to_coop`) does not reproduce.
