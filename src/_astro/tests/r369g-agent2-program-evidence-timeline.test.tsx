/** Round-369g agent-2 sweep: the Programs desk has a dated evidence timeline with a program filter. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EntityRecordView, TurnContext } from '../src/api/types.ts';
import { ProgramsDesk } from '../src/components/game/programs-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

function context(records: readonly EntityRecordView[]): TurnContext {
  return {
    ...harnessContext(),
    records,
  } as unknown as TurnContext;
}

describe('programs evidence timeline', () => {
  test('orders the dated program entries and offers a program filter', () => {
    const records = [
      {
        id: 'CRP-1',
        kind: 'conservation_program',
        label: 'CRP contract',
        fields: { deadlineDay: 120, auditDay: 30 },
      },
    ] as unknown as EntityRecordView[];
    const html = renderToStaticMarkup(
      createElement(ProgramsDesk, {
        context: context(records),
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Evidence timeline');
    expect(html).toContain('Timeline program filter');
    expect(html).toContain('day 30');
    expect(html).toContain('day 120');
    expect(html.indexOf('day 30')).toBeLessThan(html.indexOf('day 120'));
  });
});
