/** Round-254 agent-2 sweep: the export meter is announced with a description and live quote. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PowerPanel } from '../src/components/game/power-panel.tsx';

describe('power export meter accessibility', () => {
  test('announces the metered export and the export quote', () => {
    const text = renderToStaticMarkup(
      createElement(PowerPanel, {
        machines: [],
        records: [],
        powerSeam: {
          gridUp: true,
          outageDaysRemaining: 0,
          exportMeterKwh: 120,
          exportTariffCentsPerKwh: 8,
          exportCreditCents: 960,
        },
      }),
    );
    expect(text).toContain(
      'aria-label="Metered export 120 kilowatt hours"',
    );
    expect(text).toContain('role="status"');
    expect(text).toContain('Your exported power is worth $9.60.');
  });
});
