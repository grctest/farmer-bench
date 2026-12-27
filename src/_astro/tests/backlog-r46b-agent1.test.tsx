/** Round-46b: pest desk surfaces the spray applicator certification gate. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FieldEnvironmentBoard } from '../src/components/game/field-desk.tsx';
import { PestDesk } from '../src/components/game/pest-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r46b-agent1]]
function render(workers: readonly unknown[]): string {
  return renderToStaticMarkup(
    createElement(PestDesk, {
      context: {
        ...harnessContext(),
        workers,
      } as unknown as TurnContext,
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }),
  );
}

describe('pest desk applicator certification chip', () => {
  test('names the certified spray applicator', () => {
    const markup = render([
      {
        workerId: 'W-1',
        name: 'Ana',
        certifications: ['sprayer_applicator'],
      },
    ]);
    expect(markup).toContain('Spray applicator: Ana');
  });

  test('flags when nobody on the crew holds the certification', () => {
    const markup = render([
      { workerId: 'W-1', name: 'Ana', certifications: [] },
    ]);
    expect(markup).toContain('No certified spray applicator');
  });

  test('treats the exempt owner as a certified applicator', () => {
    const markup = render([
      { workerId: 'W-owner', name: 'Owner', certificationExempt: true },
    ]);
    expect(markup).toContain('Spray applicator: Owner');
  });
});

describe('field environment spray applicator gate', () => {
  const field = {
    id: 'F-001',
    sprayStop: { workWindowStatus: 'open', workWindowCode: 'OK' },
  };

  test('flags a crew with no certified spray applicator', () => {
    const markup = renderToStaticMarkup(
      createElement(FieldEnvironmentBoard, {
        context: {
          ...harnessContext(),
          workers: [{ workerId: 'W-1', name: 'Ana', certifications: [] }],
          fields: [field],
        } as unknown as TurnContext,
      }),
    );
    expect(markup).toContain('No certified spray applicator');
  });

  test('names the crew member who holds the certification', () => {
    const markup = renderToStaticMarkup(
      createElement(FieldEnvironmentBoard, {
        context: {
          ...harnessContext(),
          workers: [
            {
              workerId: 'W-1',
              name: 'Ana',
              certifications: ['sprayer_applicator'],
            },
          ],
          fields: [field],
        } as unknown as TurnContext,
      }),
    );
    expect(markup).toContain('Certified spray applicator: Ana');
  });
});
