# Stage 5 - Reputation consequences

Question: do `recordCommunityReputation` (`neighbour:<id>`), `recordWelfareReputation` (processor), `recordViolationReputation` (regulator) and `landlordReputationKey` (lease -> `landlordId`) record the right key, and does a later interaction read the updated standing?

## Verdict

Partially functional. The regulator key is written and read correctly, and the buyer-pricing read consumes it in the same run. But there is no later *regulator* interaction that reads standing, no positive regulator path, and the only recovery tool (`appeal_contract_default`) is scoped to blacklisted buyers, which the regulator can never become. Standing is therefore a one-way ratchet.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Regulator writer uses the regulator key | `reputation.ts#recordViolationReputation` lines 289-312 | source-verified | Pass |
| Neighbour writer uses `neighbour:<id>` | `reputation.ts#recordCommunityReputation` lines 459-473 | source-verified | Pass (different entity) |
| Processor writer uses processor key | `reputation.ts#recordWelfareReputation` 438-456 -> `#recordProcessorStanding` 322-352 | source-verified | Pass (different entity) |
| Landlord key resolves to `landlordId` | `reputation.ts#landlordReputationKey` lines 173-189 | source-verified | Pass (different entity) |
| Later priced interaction reads regulator standing | `buyer-standing.ts#getBuyerStanding` lines 104-155 via `regulatorComplianceFactor` | source-verified | Pass (sale outlets) |
| Later regulator interaction reads standing | `inspectionLotteryNight` and `sweepComplianceFilings` never call `getReputationScore`/`getBuyerStanding`; only `regulatorStandingView` reads it for display | source-verified | **Fail - REG-06** |
| Positive regulator adjustment exists | No caller passes a positive delta to the regulator key: the only regulator writers are `sweepComplianceFilings` (-4/-12), `auditComplianceFilings` (-12), `inspectionLotteryNight` (-4/-12), `sweepMmpDeadlines` (-2); `recordSaleReputation` uses buyer keys | source-verified | **Fail - REG-06** |
| Recovery tool reachable | `market-channels.ts#appeal_contract_default` requires a buyer on the persisted blacklist; `buyer-standing.ts#buyerStandingBlock` never lists the regulator; `restoreDefaultReputation` needs `defaults > 0`, which the regulator never gets | source-verified | No regulator recovery |

## Trace

The regulator record is keyed exactly `regulator`, and every writer uses that key through the shared `adjustReputation`. The read side has two consumers: the observation/`get_reputation` display (`regulatorStandingView`, `reputationReport`) and the priced buyer path (`getBuyerStanding`). So a caught violation or late filing does change the next sale's price and terms in the same run - the "later interaction reads the updated standing" requirement is met for the *market* interaction.

It is not met for the *regulator* interaction: inspections and filing sweeps are blind to the current standing. There is also no positive writer, no appeal, and no remediation tool for the regulator key, so once docked, standing can only stay flat or fall for the rest of the run and any later season. Whether a one-way ratchet is the intended design is not documented in `lat.md/community-welfare.md`; it is reported here as a gap rather than assumed correct.

## Findings

- **REG-06 (Medium)** - No positive or remedial path for regulator standing; later regulator interactions ignore standing. See [findings-and-fixes.md](./findings-and-fixes.md#reg-06).
