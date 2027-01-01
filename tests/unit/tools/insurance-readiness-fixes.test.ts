/** RF-11 / CE-7 / LE-17 / S-07: domain rejections are legible, harness faults are not. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';
import { toolStatusForCode } from '../../../src/farmbench/tools/registry-types.ts';
import {
  DOMAIN_REJECTION_CODES,
  isDomainRejectionCode,
  isHarnessFaultCode,
  isKnownToolCode,
} from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-tools#Tool unit tests#insurance-readiness-fixes]]
describe('domain rejection status mapping', () => {
  test('every named domain rejection maps to rejected', () => {
    for (const code of DOMAIN_REJECTION_CODES) {
      expect(toolStatusForCode(code), code).toBe('rejected');
    }
    expect(isDomainRejectionCode('CLAIM_LATE')).toBe(false);
    expect(toolStatusForCode('CLAIM_LATE')).toBe('ok');
    expect(isDomainRejectionCode('NO_PERENNIAL_BLOCK')).toBe(true);
  });

  test('harness faults stay errors and success stays ok', () => {
    expect(isHarnessFaultCode('HARNESS_ERROR')).toBe(true);
    expect(toolStatusForCode('HARNESS_ERROR')).toBe('error');
    expect(toolStatusForCode('OK')).toBe('ok');
    expect(toolStatusForCode('UNKNOWN_CODE')).toBe('error');
  });

  test('new auction, rate and perennial codes are registered', () => {
    expect(isKnownToolCode('AUCTION_OUTBID')).toBe(true);
    expect(isKnownToolCode('AUCTION_BELOW_RESERVE')).toBe(true);
    expect(isKnownToolCode('RATES_PENDING')).toBe(true);
    expect(isKnownToolCode('NO_PERENNIAL_BLOCK')).toBe(true);
  });

  test('an insurance rejection reaches the agent as rejected', async () => {
    const run = await createRun({ seed: 'rf11-rejection-status' });
    const state: FarmState = run.state;
    const entry = insuranceToolEntries.find(
      (candidate) => candidate.tool.name === 'claim_non_crop_loss',
    );
    if (entry === undefined) throw new Error('missing claim tool');
    const result = entry.tool.invoke(state, { policyId: 'MISSING' }, undefined);
    expect(result.code).toBe('UNKNOWN_POLICY');
    expect(toolStatusForCode(result.code)).toBe('rejected');

    const enrolled = insuranceToolEntries.find(
      (candidate) => candidate.tool.name === 'enroll_non_crop_policy',
    );
    if (enrolled === undefined) throw new Error('missing enrollment tool');
    const withAsset: FarmState = {
      ...state,
      clock: { ...state.clock, day: 100 },
      structures: [
        ...(state.structures ?? []),
        {
          id: 'NC-REJECT',
          name: 'Insured structure',
          capacity: 1,
          capacityUnit: 'head',
          condition: 100,
          resaleValueCents: 1000,
        },
      ],
    };
    const policy = enrolled.tool.invoke(
      withAsset,
      {
        policyId: 'NC-REJECT',
        sumInsuredCents: 100,
        rate: 0.05,
        renewalDay: 365,
        deductibleCents: 0,
        carriedCents: 0,
      },
      undefined,
    );
    const denied = entry.tool.invoke(
      policy.state,
      { policyId: 'NC-REJECT', lossCents: 100, lossDay: 1, reportedDay: 100 },
      undefined,
    );
    expect(denied.code).toBe('CLAIM_DENIED');
    expect(toolStatusForCode(denied.code)).toBe('rejected');
  });
});
