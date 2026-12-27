/** Round-47c: pest desk flags ineligible beneficial releases per field. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { PestDesk } from '../src/components/game/pest-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r47c-agent1]]
describe('pest desk beneficial eligibility', () => {
  test('names the refusal reason for an ineligible beneficial on the chosen field', () => {
    const markup = renderToStaticMarkup(
      createElement(PestDesk, {
        context: {
          ...harnessContext(),
          fields: [
            {
              fieldId: 'F-001',
              beneficialEligibility: [
                {
                  beneficialId: 'lacewing',
                  eligible: false,
                  reason: 'INCOMPATIBLE_BENEFICIAL',
                },
              ],
            },
          ],
          desks: {
            beneficials: {
              profiles: [
                {
                  id: 'lacewing',
                  name: 'Green lacewings',
                  targetPestIds: ['soybean_aphid'],
                  efficacy: 0.3,
                  costCentsPerAcre: 2200,
                  persistenceDays: 35,
                },
              ],
              maxActivePerField: 2,
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Green lacewings');
    expect(markup).toContain('Not eligible on F-001');
    expect(markup).toContain('does not fit this field');
  });

  test('does not flag an eligible beneficial', () => {
    const markup = renderToStaticMarkup(
      createElement(PestDesk, {
        context: {
          ...harnessContext(),
          fields: [
            {
              fieldId: 'F-001',
              beneficialEligibility: [
                { beneficialId: 'lacewing', eligible: true },
              ],
            },
          ],
          desks: {
            beneficials: {
              profiles: [
                {
                  id: 'lacewing',
                  name: 'Green lacewings',
                  targetPestIds: ['soybean_aphid'],
                  efficacy: 0.3,
                  costCentsPerAcre: 2200,
                  persistenceDays: 35,
                },
              ],
              maxActivePerField: 2,
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).not.toContain('Not eligible on F-001');
  });
});
