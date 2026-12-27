/** Round-54: field environment board renders the published imagery reading. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FieldEnvironmentBoard } from '../src/components/game/field-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r54-agent1]]
describe('field environment imagery', () => {
  test('renders confidence, freshness and advice for a published reading', () => {
    const markup = renderToStaticMarkup(
      createElement(FieldEnvironmentBoard, {
        context: {
          ...harnessContext(),
          fields: [
            {
              fieldId: 'F-001',
              id: 'F-001',
              imagery: {
                orderId: 'IMG-F-001-0-1-1',
                productId: 'satellite_ndvi',
                confidence: 0.72,
                fresh: true,
                daysToExpiry: 9,
                validUntilDay: 19,
                nitrogenFactor: 1.02,
                irrigationFactor: 0.95,
                enablingTool: 'apply_imagery_prescription',
              },
            },
          ],
        } as unknown as TurnContext,
      }),
    );
    expect(markup).toContain('Imagery (satellite_ndvi)');
    expect(markup).toContain('72%');
    expect(markup).toContain('valid 9 more day(s)');
    expect(markup).toContain('N ×1.02');
  });

  test('prints no imagery line without a reading', () => {
    const markup = renderToStaticMarkup(
      createElement(FieldEnvironmentBoard, {
        context: {
          ...harnessContext(),
          fields: [{ fieldId: 'F-001', id: 'F-001' }],
        } as unknown as TurnContext,
      }),
    );
    expect(markup).not.toContain('Imagery (');
  });
});
