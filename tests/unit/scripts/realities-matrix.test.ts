/** Farming realities matrix. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  parseRealityEvidence,
  parseRealityRegister,
  renderRealitiesMatrix,
} from '../../../scripts/realities_matrix.ts';

const register = `# Register

## 2. Register by Domain

### A. Land

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| A1 | Land ownership | F2 | TRD | ✔ 08 §2 |
| A2 | Succession | — | — | ◇ 16 §1; ✖ planned system |
| A3 | Irrigation engineering | F2 | CAP | ✔ 04 §4 options; deep engineering ◇ 16 §2 |

## 3. Cross-Cutting Realities
`;

const evidence = {
  A1: {
    status: 'partial',
    state: 'State evidence',
    mechanic: 'Mechanic evidence',
    observationTool: 'Tool evidence',
    costTime: 'Cost evidence',
    event: 'Event gap',
    outcomeMetric: 'Outcome evidence',
    test: 'Test evidence',
    calibration: 'Calibration gap',
  },
};

// @lat: [[unit-scripts#Script unit tests#farming realities matrix]]
describe('farming realities matrix', () => {
  test('parses canonical rows and keeps specification status distinct', () => {
    const rows = parseRealityRegister(register);

    expect(rows).toEqual([
      {
        id: 'A1',
        reality: 'Land ownership',
        fidelity: 'F2',
        challenges: 'TRD',
        specification: '✔ 08 §2',
      },
      {
        id: 'A2',
        reality: 'Succession',
        fidelity: '—',
        challenges: '—',
        specification: '◇ 16 §1; ✖ planned system',
      },
      {
        id: 'A3',
        reality: 'Irrigation engineering',
        fidelity: 'F2',
        challenges: 'CAP',
        specification: '✔ 04 §4 options; deep engineering ◇ 16 §2',
      },
    ]);

    const matrix = renderRealitiesMatrix(rows);
    expect(matrix).toContain('Evidence mapping pending');
    expect(matrix).toContain('Deferred/excluded in Plan 19');
    expect(matrix).toContain('Not mapped');
    const mixedStatusRow = matrix
      .split('\n')
      .find((line) => line.startsWith('| A3 |'));
    expect(mixedStatusRow).toContain('| Evidence mapping pending |');
  });

  test('renders mapped evidence while leaving acceptance explicitly open', () => {
    const rows = parseRealityRegister(register);
    const mappings = parseRealityEvidence(JSON.stringify(evidence), rows);
    const matrix = renderRealitiesMatrix(rows, mappings);
    const mappedRow = matrix
      .split('\n')
      .find((line) => line.startsWith('| A1 |'));

    expect(matrix).toContain('Evidence mappings linked: 1');
    expect(mappedRow).toContain('| State evidence | Mechanic evidence |');
    expect(mappedRow).toContain('| partial; acceptance open |');
  });

  test('rejects unknown IDs, missing cells and invalid statuses', () => {
    const rows = parseRealityRegister(register);
    expect(() =>
      parseRealityEvidence(
        JSON.stringify({ ...evidence, Z99: evidence.A1 }),
        rows,
      ),
    ).toThrow('unknown ID Z99');

    const missingCell = structuredClone(evidence);
    missingCell.A1.calibration = ' ';
    expect(() =>
      parseRealityEvidence(JSON.stringify(missingCell), rows),
    ).toThrow('missing or blank calibration cell');

    const invalidStatus = structuredClone(evidence);
    invalidStatus.A1.status = 'complete';
    expect(() =>
      parseRealityEvidence(JSON.stringify(invalidStatus), rows),
    ).toThrow('invalid status');
  });

  test('rejects empty cells and duplicate reality IDs', () => {
    expect(() =>
      parseRealityRegister(
        register.replace(
          '| A1 | Land ownership | F2 | TRD | ✔ 08 §2 |',
          '| A1 | Land ownership | F2 |  | ✔ 08 §2 |',
        ),
      ),
    ).toThrow('empty or malformed reality row');

    expect(() =>
      parseRealityRegister(
        register.replace(
          '| A2 | Succession | — | — | ◇ 16 §1; ✖ planned system |',
          '| A1 | Succession | — | — | ◇ 16 §1; ✖ planned system |',
        ),
      ),
    ).toThrow('duplicate reality ID A1');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(parseRealityEvidence).not.toBeAny();
expectTypeOf(parseRealityRegister).not.toBeAny();
expectTypeOf(renderRealitiesMatrix).not.toBeAny();
