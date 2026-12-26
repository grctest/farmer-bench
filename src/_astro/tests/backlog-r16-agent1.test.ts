/** Round-16 pest crop value wait-note pricing. */
import { describe, expect, test } from 'bun:test';
import {
  protectionCompare,
  protectionReadouts,
} from '../src/game/pest-plan';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r16-agent1]]
describe('round-16 pest crop value wait note', () => {
  test('crop value reaches the protection readout and prices the wait note', () => {
    const readouts = protectionReadouts([], [
      {
        fieldId: 'F-001',
        cropId: 'corn',
        cropValueCentsPerAcre: 101_200,
        profiles: [
          {
            profileId: 'corn_rootworm',
            name: 'Corn rootworm',
            kind: 'insect',
            actionThreshold: 0.4,
            maxYieldLossPct: 0.25,
            provisional: false,
            treatmentCostCentsPerAcre: 2600,
            treatmentEfficacy: 0.8,
          },
        ],
      },
    ]);
    const readout = readouts[0];
    expect(readout?.cropValueCentsPerAcre).toBe(101_200);
    const options = protectionCompare({
      acres: 40,
      ...(readout?.cropValueCentsPerAcre === undefined
        ? {}
        : { cropValueCentsPerAcre: readout.cropValueCentsPerAcre }),
      ...(readout?.treatmentCostCentsPerAcre === undefined
        ? {}
        : { treatmentCostCentsPerAcre: readout.treatmentCostCentsPerAcre }),
      ...(readout?.treatmentEfficacy === undefined
        ? {}
        : { treatmentEfficacy: readout.treatmentEfficacy }),
      maxYieldLossPct: readout?.maxYieldLossPct ?? 0,
      pressure: readout?.pressure ?? 0.5,
      ...(readout?.provisional === undefined
        ? {}
        : { provisional: readout.provisional }),
    });
    const wait = options.find((option) => option.id === 'wait');
    expect(wait?.note).toContain('at catalog crop value');
    expect(wait?.note).toContain('$127/ac');
  });
});
