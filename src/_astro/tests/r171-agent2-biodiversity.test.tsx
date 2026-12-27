/** Round-171 agent-2 sweep: a biodiversity program card from the ecosystem projection. */
import { describe, expect, test } from 'bun:test';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { buildObservation } from '../../farmbench/engine/observe.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { TurnContext } from '../src/api/types.ts';
import { ProgramsDesk } from '../src/components/game/programs-desk.tsx';

const catalog = await loadCatalogBundle();

describe('biodiversity program card', () => {
  test('publishes the ecosystem program catalogue on the observation', () => {
    const observation = buildObservation(buildStartingState(catalog));
    const program = observation.catalogues?.ecosystemPrograms?.find(
      (row) => row.kind === 'biodiversity',
    );
    expect(program?.id).toBe('eco-biodiversity');
    expect(program?.creditUnit).toBe('habitat-acre-year');
    expect(program?.creditPriceCents).toBe(2200);
    expect(program?.registryFeeCentsPerAcre).toBe(400);
    expect(program?.creditRatePerAcreYear).toBe(1);
    expect(program?.enablingTool).toBe('enroll_ecosystem_market');
  });

  test('renders the card with terms and the enrolled biodiversity record', () => {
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
    const actions = [
      {
        id: 'enroll',
        toolName: 'enroll_ecosystem_market',
        label: 'Enroll in ecosystem market',
        description: 'Enroll a field in an ecosystem program',
        available: true,
        propertyKeys: [],
      },
    ] as unknown as ComponentProps<typeof ProgramsDesk>['actions'];
    const text = renderToStaticMarkup(
      createElement(ProgramsDesk, {
        context,
        actions,
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(text).toContain('Pollinator habitat program');
    expect(text).toContain('Biodiversity');
    expect(text).toContain('1 record');
    expect(text).toContain('12 acres enrolled');
    expect(text).toContain('habitat-acre-year per acre-year');
    expect(text).toContain('$22.00');
    expect(text).toContain('$4.00/acre');
    expect(text).toContain('5-year contract');
    expect(text).toContain('Enroll in ecosystem market');
  });
});
