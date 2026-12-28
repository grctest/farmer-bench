/** Round-379c agent-2 sweep: the plan tray names blocked steps before Run plan. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PlanTray } from '../src/components/game/plan-tray.tsx';

describe('plan tray step verdicts', () => {
  test('shows a chip per step and names blocked steps', () => {
    const markup = renderToStaticMarkup(
      createElement(PlanTray, {
        plan: { entries: [] },
        preview: [
          {
            name: 'apply_lime',
            ok: true,
            code: 'OK',
            stateChanged: true,
            changedSections: [],
          },
          {
            name: 'plant_crop',
            ok: false,
            code: 'NO',
            stateChanged: false,
            changedSections: [],
            message: 'soil too wet',
          },
        ],
        roundsLeft: 2,
        busy: false,
        onRun: () => undefined,
        onPreview: () => undefined,
        onClear: () => undefined,
        onMove: () => undefined,
        onRemove: () => undefined,
      }),
    );
    expect(markup).toContain('apply_lime · allowed');
    expect(markup).toContain('plant_crop · blocked');
    expect(markup).toContain('Blocked steps: plant_crop');
    expect(markup).toContain('soil too wet');
  });
});
