/** Round-45c: certification desk renders the published catalog programs. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CertificationDesk } from '../src/components/game/certification-desk.tsx';
import { PeopleDesk } from '../src/components/game/people-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r45c-agent1]]
describe('certification desk available programs', () => {
  test('renders the catalog programs before any application exists', () => {
    const markup = renderToStaticMarkup(
      createElement(CertificationDesk, {
        context: {
          session: { day: 50, yearIndex: 0 },
          records: [],
          deadlines: [],
          alerts: [],
          observation: {},
          desks: {
            sales: {
              credentials: {
                certifications: [],
                availablePrograms: [
                  {
                    id: 'organic',
                    name: 'USDA Organic',
                    category: 'organic',
                    transitionYears: 3,
                    premiumPct: 18,
                    premiumCarryoverOnly: false,
                    feeCentsPerAcre: 3000,
                    auditProbabilityPct: 25,
                    annualRecordRequirement: 1,
                    eligibleCrops: ['corn', 'soybean'],
                    eligibleProducts: [],
                    reachableThisRun: true,
                  },
                  {
                    id: 'organic_transitional',
                    name: 'Organic Transitional',
                    category: 'organic',
                    transitionYears: 0,
                    premiumPct: 9,
                    premiumCarryoverOnly: true,
                    feeCentsPerAcre: 1500,
                    auditProbabilityPct: 10,
                    annualRecordRequirement: 1,
                    eligibleCrops: ['corn'],
                    eligibleProducts: [],
                    reachableThisRun: false,
                  },
                ],
              },
            },
          },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Available programs');
    expect(markup).toContain('USDA Organic');
    expect(markup).toContain('18%');
    expect(markup).toContain('30.00');
    expect(markup).toContain('Organic Transitional');
    expect(markup).toContain('unreachable this run');
    expect(markup).toContain('reachable');
  });
});

describe('people desk onboarding ramp day', () => {
  test('shows the ramp completion day from the published rampDaysRemaining', () => {
    const markup = renderToStaticMarkup(
      createElement(PeopleDesk, {
        context: {
          turnId: 'turn-1',
          session: {
            sessionId: 's',
            runRef: 'r',
            mode: 'manual',
            status: 'awaiting_turn',
            participant: 'local',
            seedVisible: false,
            day: 10,
            yearIndex: 0,
            horizonDays: 365,
            phase: 'morning',
            roundsLeft: 4,
            cashCents: 100_000,
            debtCents: 0,
            autonomyLabel: 'human',
            practice: false,
            resumable: false,
          },
          observation: {},
          weather: { today: null, days: [] },
          alerts: [],
          deadlines: [],
          fields: [],
          herds: [],
          workOrders: [],
          machines: [],
          workers: [
            {
              workerId: 'W-1',
              name: 'Alex',
              role: 'hand',
              wageCentsPerHour: 1800,
              skill: 0.6,
              fatigue: 40,
              rampDaysRemaining: 5,
            },
          ],
          housings: [],
          inventory: [],
          crops: [],
          products: [],
          records: [],
          marketPrices: [],
          finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
          tools: [],
          roundBudget: { used: 1, left: 4, max: 5 },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Ramping 5d');
    expect(markup).toContain('full hours day 15');
  });
});
