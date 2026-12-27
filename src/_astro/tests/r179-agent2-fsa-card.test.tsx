/** Round-179 agent-2 sweep: FSA base/APH card with filed-vs-planted bars. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { ProgramsDesk } from '../src/components/game/programs-desk.tsx';

describe('FSA card on the Programs desk', () => {
  test('renders base acres, APH and filed-vs-planted bars', () => {
    const context = {
      session: { day: 3 },
      records: [],
      deadlines: [],
      desks: {
        fsa: {
          signupWindowOpen: true,
          enablingTool: 'get_programs',
          crops: [
            {
              crop: 'corn',
              election: 'PLC',
              enrolled: true,
              eligible: true,
              documentsComplete: true,
              baseAcres: 20,
              aphYield: 180,
              plantedAcres: 16,
              plantedSource: 'standing',
              filedAcres: 16,
              paymentCents: 14_000,
            },
          ],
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
    expect(text).toContain('FSA base and acreage evidence');
    expect(text).toContain('Signup open');
    expect(text).toContain('Corn');
    expect(text).toContain('PLC');
    expect(text).toContain('APH');
    expect(text).toContain('180');
    expect(text).toContain('Base');
    expect(text).toContain('20');
    expect(text).toContain('Filed');
    expect(text).toContain('planted against base acres');
    expect(text).toContain('filed against planted acres');
    expect(text).toContain('$140.00');
  });

  test('names a missing acreage report instead of inventing a filed bar', () => {
    const context = {
      session: { day: 3 },
      records: [],
      deadlines: [],
      desks: {
        fsa: {
          signupWindowOpen: false,
          enablingTool: 'get_programs',
          crops: [
            {
              crop: 'corn',
              election: null,
              enrolled: false,
              eligible: false,
              documentsComplete: false,
              baseAcres: 20,
              aphYield: 180,
              plantedAcres: 0,
              plantedSource: 'base_acres',
              filedAcres: null,
              paymentCents: 0,
            },
          ],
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
    expect(text).toContain('No acreage report filed');
    expect(text).toContain('Signup closed');
  });
});
