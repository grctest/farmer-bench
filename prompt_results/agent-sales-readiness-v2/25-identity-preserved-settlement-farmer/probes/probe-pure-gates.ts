/**
 * Pure-helper probe: specialty gate outcomes and settlement arithmetic.
 * No engine run, no seed, no state.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/25-identity-preserved-settlement-farmer/probes/probe-pure-gates.ts
 */
import {
  identityPreservedSettlementCents,
  specialtyIdentityGates,
  specialtyProgrammePremiumCentsPerBu,
  specialtyProgrammeUnit,
} from '../../../../src/farmbench/engine/specialty-contracts.ts';

const conforming = identityPreservedSettlementCents({
  quantityBu: 1000,
  commodityPriceCentsPerBu: 500,
  ipPremiumCentsPerBu: 500,
  passedSpec: true,
});
const failed = identityPreservedSettlementCents({
  quantityBu: 1000,
  commodityPriceCentsPerBu: 500,
  ipPremiumCentsPerBu: 500,
  passedSpec: false,
});
console.log('SETTLEMENT:', JSON.stringify({ conforming, failed, delta: conforming - failed }));
for (const programme of [
  'ip_corn',
  'ethanol_processor',
  'fresh_pumpkin',
  'ware_potato',
  'premium_alfalfa',
  'florist_recurring',
]) {
  console.log(
    'GATES:',
    programme,
    JSON.stringify(specialtyIdentityGates(programme, {})),
    'premium',
    specialtyProgrammePremiumCentsPerBu(programme),
    'unit',
    specialtyProgrammeUnit(programme),
  );
}
