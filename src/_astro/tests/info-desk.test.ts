import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { MemoryDeskView, TurnContext } from '../src/api/types.ts';
import { InfoDesk } from '../src/components/game/info-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#info-desk]]
type Tab = 'inbox' | 'notebook' | 'sources' | 'skill' | 'settings';

function render(
  defaultTab: Tab,
  alerts: readonly unknown[] = [],
  memory?: MemoryDeskView,
  options: {
    readonly information?: Record<string, unknown>;
    readonly session?: Record<string, unknown>;
    readonly records?: readonly Record<string, unknown>[];
    readonly catalogues?: Record<string, unknown>;
  } = {},
): string {
  const context = {
    session: { day: 3, phase: 'morning', cashCents: 1000, ...options.session },
    records: options.records ?? [
      {
        kind: 'sensor',
        id: 'S-1',
        fields: { units: 'mm', lastReading: 12 },
      },
      {
        kind: 'advice',
        id: 'A-1',
        fields: { topic: 'spray window', value: 4, confidence: 'medium' },
      },
    ],
    fields: [],
    alerts,
    deadlines: [],
    desks: {
      information: {
        subscriptionIds: [],
        coveredSourceIds: [],
        noiseMultiplier: 1,
        adviceSources: [],
        adviceReads: [
          {
            id: 'READ-1',
            sourceId: 'agronomist',
            topic: 'spray window',
            ageDays: 2,
            expiresAt: { yearIndex: 0, day: 9 },
            lagDays: 1,
            accuracy: 0.7,
            bias: 0.1,
            confidence: { accuracy: 0.7, bias: 0.1, label: 'medium' },
          },
        ],
        pendingAdvice: [],
        enablingTool: 'get_advice',
        ...options.information,
      },
      marketReport: {},
      ...(options.catalogues === undefined
        ? {}
        : { catalogues: options.catalogues }),
      ...(memory === undefined ? {} : { memory }),
    },
  } as unknown as TurnContext;
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(
    createElement(InfoDesk, {
      context,
      actions: [],
      onOpenAction: () => undefined,
      detail: undefined,
      defaultTab,
    }),
  );
  return window.document.body.textContent ?? '';
}

describe('info desk workbench', () => {
  test('inbox is the default and keeps advice age and confidence', () => {
    const text = render('inbox');
    expect(text).toContain('Inbox');
    expect(text).toContain('Advice inbox');
    expect(text).toContain('Advice reads');
    expect(text).toContain('2d old');
    expect(text).toContain('medium confidence');
    expect(text).not.toContain('undefined');
  });

  test('a stale rumour is marked, not silently aged', () => {
    const text = render('inbox', [], undefined, {
      information: {
        rumours: [
          {
            id: 'R-stale',
            tag: 'price',
            sourceTag: 'neighbour_coffee',
            reliability: 0.6,
            claimAgeDays: 12,
            stale: true,
            trackRecord: 'not-recorded',
          },
        ],
      },
    });
    expect(text).toContain('claim about 12 days old');
    expect(text).toContain('older than the phase it describes');
    expect(text).not.toContain('undefined');
  });

  test('consult reply card keeps the specialist, fee, reply day and conflict', () => {
    const text = render('inbox', [
      {
        id: 'consult:C-1:advice',
        specialistId: 'agronomist',
        specialistLabel: 'Crop consultant',
        topic: 'crop',
        replyState: 'ready',
        arrivalDay: 5,
        briefQuality: 7,
        conflictOfInterest: true,
        costCents: 15000,
        confidence: 0.86,
        suggestion: 'investigate',
        enablingTool: 'scout_field',
      },
    ]);
    expect(text).toContain('Crop consultant');
    expect(text).toContain('reply in 2 days (day 5)');
    expect(text).toContain('$150.00 charged at request');
    expect(text).toContain('86%');
    expect(text).toContain('Conflict disclosed');
    expect(text).not.toContain('Reply kind');
    expect(text).toContain('Second opinion');
    expect(text).toContain('Next: Scout Field');
    expect(text).not.toContain('undefined');
  });

  test('a late consult reply is flagged and keeps its fee visible', () => {
    const text = render('inbox', [
      {
        id: 'consult:C-2:advice',
        specialistId: 'agronomist',
        specialistLabel: 'Crop consultant',
        topic: 'crop',
        replyState: 'ready',
        arrivalDay: 1,
        costCents: 15000,
        enablingTool: 'scout_field',
      },
    ]);
    expect(text).toContain('reply late');
    expect(text).toContain('$150.00 charged at request');
  });

  test('an expiry across the year boundary names the year and countdown', () => {
    const text = render('inbox', [], undefined, {
      information: {
        adviceReads: [
          {
            id: 'READ-Y',
            sourceId: 'agronomist',
            topic: 'spray window',
            ageDays: 2,
            expiresAt: { yearIndex: 1, day: 9 },
            confidence: { label: 'medium' },
            questionFit: 'fit',
          },
        ],
      },
    });
    expect(text).toContain('year 2, day 9');
    expect(text).toContain('days left');
    expect(text).toContain('question fit: fit');
    expect(text).not.toContain('undefined');
  });

  test('strip trials say when there is no estimate yet or one spans zero', () => {
    const text = render('skill', [], undefined, {
      records: [
        {
          kind: 'trial',
          id: 'T-1',
          fields: { subject: 'cover crop', intervalLow: -2, intervalHigh: 4 },
        },
        {
          kind: 'trial',
          id: 'T-2',
          fields: { subject: 'seed rate' },
        },
      ],
    });
    expect(text).toContain('spans zero');
    expect(text).toContain('no estimate yet');
    expect(text).not.toContain('open–open');
  });

  test('sources tab scores per-source calibration and marks quiet sources', () => {
    const text = render('sources', [], undefined, {
      information: {
        adviceReads: [
          {
            id: 'READ-1',
            sourceId: 'agronomist',
            topic: 'spray window',
            outcomeToDate: {
              forecastId: 'F-1',
              subjectId: 'S-1',
              realizedValue: 5,
              error: 1,
              intervalHit: true,
            },
          },
        ],
        adviceSources: [
          { id: 'agronomist', kind: 'advisor', biasScore: 0.75 },
          { id: 'grain_buyer', kind: 'advisor' },
        ],
      },
    });
    expect(text).toContain('Source calibration');
    expect(text).toContain('quiet');
    expect(text).toContain('1/1');
    expect(text).toContain('Trust');
    expect(text).toContain('75%');
  });

  test('town board ranks by the published band and names its speakers', () => {
    const text = render('inbox', [], undefined, {
      session: { phase: 'morning', cashCents: 1000 },
      information: {
        rumours: [
          {
            id: 'R-low',
            tag: 'price',
            sourceTag: 'neighbour_coffee',
            reliability: 0.4,
            claimAgeDays: 2,
            stale: false,
            trackRecord: 'not-recorded',
          },
          {
            id: 'R-high',
            tag: 'local_yield',
            sourceTag: 'grain_buyer',
            reliability: 0.8,
            claimAgeDays: 1,
            stale: false,
            trackRecord: 'not-recorded',
          },
        ],
        knowledgeFlags: [
          {
            flagId: 'grain_rescue',
            reduction: 0.25,
            appliesTo: 'advice-fidelity',
          },
        ],
        eventOffers: [
          {
            eventId: 'harvest_fair',
            phase: 'evening',
            ownerHours: 2,
            feeCents: 5000,
            flagId: 'cdl_renewal',
          },
        ],
      },
    });
    expect(text).toContain('Most reliable first');
    expect(text).toContain('not a measured hit rate');
    expect(text.indexOf('usually right')).toBeLessThan(
      text.indexOf('often wrong'),
    );
    expect(text).toContain('Speakers');
    expect(text).toContain('Grain Buyer');
    expect(text).toContain('Neighbour Coffee');
    expect(text).not.toContain('one voice today');
    expect(text).toContain('What you already know: 1 flag - Grain Rescue.');
    expect(text).toContain(
      'cannot attend: needs the evening phase - this session is in morning',
    );
    expect(text).toContain('Owner hours left are not published');
    expect(text).toContain('hit rate not published');
    expect(text).not.toContain('undefined');
  });

  test('town board says when the whole board is one voice', () => {
    const text = render('inbox', [], undefined, {
      information: {
        rumours: [
          {
            id: 'R-1',
            tag: 'price',
            sourceTag: 'neighbour_coffee',
            reliability: 0.6,
            trackRecord: 'not-recorded',
          },
        ],
      },
    });
    expect(text).toContain('one voice today');
    expect(text).toContain(
      'independent agreement between speakers cannot be shown',
    );
  });

  test('sources tab keeps the sensor and subscription shelves', () => {
    const text = render('sources');
    expect(text).toContain('My sensors');
    expect(text).toContain('Subscription shelf');
    expect(text).toContain('Source catalog');
    expect(text).toContain('Coverage matrix');
    expect(text).not.toContain('undefined');
  });

  test('skill tab keeps forecasts and trials', () => {
    const text = render('skill');
    expect(text).toContain('Reports, forecasts & trials');
    expect(text).toContain('Forecast-skill audit');
    expect(text).toContain('Strip-trial results');
    expect(text).not.toContain('undefined');
  });

  test('notebook tab renders the memory desk with overflow and archive', () => {
    const text = render('notebook', [], {
      sections: [
        {
          section: 'plans',
          entryCount: 1,
          entryIds: ['plan-1'],
          legacyChars: 0,
          archivedCount: 1,
          latestStamp: { yearIndex: 0, day: 4 },
        },
      ],
      archive: [
        {
          section: 'plans',
          entryId: 'plan-1',
          value: { what: 'spray field 2' },
          reason: 'overwritten',
          stamp: { yearIndex: 0, day: 4 },
          truncated: false,
        },
      ],
      archiveNextCursor: null,
      archiveTotal: 1,
      archiveOverflowCount: 3,
      scratchpad: '',
      scratchpadChars: 0,
      enablingTool: 'get_memory',
      updateTool: 'update_memory',
    });
    expect(text).toContain('Farm notebook');
    expect(text).toContain('Archive browser');
    expect(text).toContain('Archive overflow');
    expect(text).toContain('3 oldest entries were dropped');
    expect(text).toContain('Scratchpad');
    expect(text).toContain('spray field 2');
    expect(text).toContain('Save receipt');
    expect(text).toContain('does not report which entries persisted');
    expect(text).not.toContain('undefined');
  });

  test('settings tab keeps record search and details', () => {
    const text = render('settings');
    expect(text).toContain('Information records');
    expect(text).toContain('Record details');
    expect(text).toContain('Desk settings');
    expect(text).not.toContain('undefined');
  });
});

describe('info desk delivered lag and charged fee', () => {
  test('shows the delivered lag and waived fee when the subscription covers the read', () => {
    const text = render('inbox', [], undefined, {
      information: {
        adviceReads: [
          {
            id: 'READ-2',
            sourceId: 'agronomist',
            topic: 'spray window',
            ageDays: 1,
            expiresAt: { yearIndex: 0, day: 9 },
            lagDays: 3,
            deliveredLagDays: 0,
            costCents: 5000,
            chargedCostCents: 0,
            accuracy: 0.7,
            bias: 0.1,
            confidence: { accuracy: 0.7, bias: 0.1, label: 'medium' },
          },
        ],
      },
    });
    expect(text).toContain('0 days delivered (list 3)');
    expect(text).toContain('waived (list $50.00)');
    expect(text).not.toContain('Source price');
  });
});

describe('info desk subscription lag', () => {
  test('the subscription shelf names the lag each plan removes', () => {
    const text = render('sources', [], undefined, {
      information: {
        availableSubscriptions: [
          {
            id: 'market_news',
            costCents: 24000,
            noiseMultiplier: 0.65,
            durationDays: 365,
            coveredSourceIds: ['market_analyst'],
            enablingTool: 'subscribe',
            lagReductionDays: 1,
          },
          {
            id: 'weather_premium',
            costCents: 18000,
            noiseMultiplier: 0.6,
            durationDays: 365,
            coveredSourceIds: ['paid_weather_service'],
            enablingTool: 'subscribe',
            lagReductionDays: 0,
          },
          {
            id: 'no_lag_published',
            costCents: 1000,
            noiseMultiplier: 1,
            durationDays: 30,
            coveredSourceIds: [],
            enablingTool: 'subscribe',
          },
        ],
      },
    });
    expect(text).toContain('shortens covered advice lag by 1 day');
    expect(text).toContain('does not shorten advice lag');
    expect(text).toContain('lag reduction not published');
  });
});

describe('info desk subscription expiry year', () => {
  test('the expiring banner and row name the expiry year', () => {
    const text = render('sources', [], undefined, {
      records: [
        {
          kind: 'subscription',
          id: 'market_news',
          fields: {
            expiresDay: 10,
            expiresYearIndex: 0,
            durationDays: 365,
          },
        },
      ],
    });
    expect(text).toContain('day 10 of year 1');
    expect(text).toContain('expires in 7 days on day 10 of year 1');
  });
});

describe('info desk sensor shelf', () => {
  test('compares the published sensor models with price, coverage and noise', () => {
    const text = render('sources', [], undefined, {
      catalogues: {
        sensors: [
          {
            id: 'soil-probe-1',
            name: 'Soil probe',
            kind: 'soil_probe',
            costCents: 12000,
            installOwnerHours: 0.5,
            coverageAcres: 80,
            lifetimeDays: 1200,
            noiseMultiplier: 0.7,
            description: 'Tracks moisture at depth.',
          },
        ],
      },
    });
    expect(text).toContain('Sensor shelf');
    expect(text).toContain('Soil probe');
    expect(text).toContain('$120.00');
    expect(text).toContain('80 ac');
    expect(text).toContain('×0.7');
    expect(text).toContain('1200 days');
  });
});
