/** Round-367f agent-2 sweep: a blocked Next button shows the missing requirement beside it. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActionWizard } from '../src/components/common/game-flows.tsx';

describe('wizard next blocked reason', () => {
  test('renders the missing requirement beside a disabled Next button', () => {
    const html = renderToStaticMarkup(
      createElement(ActionWizard, {
        steps: [{ id: 'policy', label: 'Policy' }],
        activeStep: 0,
        stage: 'step',
        canNext: false,
        nextBlockedReason: 'Pick a policy first.',
        onNext: () => undefined,
        children: null,
      }),
    );
    expect(html).toContain('Pick a policy first.');
    expect(html).toContain('disabled');
  });

  test('hides the reason when Next is enabled', () => {
    const html = renderToStaticMarkup(
      createElement(ActionWizard, {
        steps: [{ id: 'policy', label: 'Policy' }],
        activeStep: 0,
        stage: 'step',
        canNext: true,
        nextBlockedReason: 'Pick a policy first.',
        onNext: () => undefined,
        children: null,
      }),
    );
    expect(html).not.toContain('Pick a policy first.');
  });
});
