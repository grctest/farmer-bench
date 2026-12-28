/** Round-371g agent-2 sweep: each certification deadline ships its enabling action. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { CertificationDesk } from '../src/components/game/certification-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

function context(): TurnContext {
  const base = harnessContext();
  return {
    ...base,
    deadlines: [
      {
        kind: 'certification_audit',
        daysUntil: 5,
        enablingTool: 'record_certification',
      },
    ],
  } as unknown as TurnContext;
}

const action = {
  id: 'record-certification',
  toolName: 'record_certification',
  label: 'Record certification',
  description: 'File a dated certification record',
  available: true,
  propertyKeys: [],
  suggestedValues: {},
  targets: [],
  inputs: [],
  verb: 'market',
} as never;

describe('certification deadline action', () => {
  test('renders the deadline enabling action beside the deadline row', () => {
    const html = renderToStaticMarkup(
      createElement(CertificationDesk, {
        context: context(),
        actions: [action],
        onOpenAction: () => undefined,
      }),
    );
    const start = html.indexOf('aria-label="Related certification deadlines"');
    const tail = html.slice(start);
    const list = tail.slice(0, tail.indexOf('</ul>'));
    expect(list).toContain('Record certification');
  });
});
