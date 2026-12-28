/** Round-269 agent-2 sweep: an advisory imagery measurement is surfaced on the biodiversity card. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { ProgramsDesk } from '../src/components/game/programs-desk.tsx';

describe('ecosystem measurement advisory', () => {
  test('flags a biodiversity record whose verification is an advisory measurement', () => {
    const context = {
      session: { day: 3 },
      records: [],
      deadlines: [],
      desks: {
        catalogues: {
          ecosystemPrograms: [
            {
              id: 'eco-biodiversity',
              name: 'Pollinator habitat program',
              kind: 'biodiversity',
              practice: 'habitat_strip',
              creditUnit: 'habitat-acre-year',
              creditPriceCents: 2200,
              registryFeeCentsPerAcre: 400,
              contractYears: 5,
              creditRatePerAcreYear: 1,
              eligibleCropIds: ['corn', 'soybean'],
              enablingTool: 'enroll_ecosystem_market',
            },
          ],
        },
        sales: {
          ecosystem: {
            verifiedCredits: 1,
            records: [
              {
                id: 'ECO-1',
                programId: 'eco-biodiversity',
                status: 'verified',
                settlementQuoteCents: 26_400,
                measurementAdvisory: true,
                evidenceLogged: 1,
                enablingTool: 'settle_ecosystem_credits',
                terms: {
                  program: 'Pollinator habitat program',
                  kind: 'biodiversity',
                  practice: 'habitat_strip',
                  years: 5,
                  priceCents: 2200,
                  unit: 'habitat-acre-year',
                  feeCentsPerAcre: 400,
                  acres: 12,
                },
              },
            ],
          },
        },
      },
    } as unknown as TurnContext;
    const text = renderToStaticMarkup(
      createElement(ProgramsDesk, {
        context,
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(text).toContain('Advisory measurement: no fresh imagery backs at least one record');
  });
});
