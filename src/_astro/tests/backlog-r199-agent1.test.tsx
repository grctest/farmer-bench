/** Round-199: equipment desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EquipmentDesk } from '../src/components/game/equipment-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r199-agent1]]
describe('equipment desk glossary chips', () => {
  test('renders calibration, service-hours, trafficable and reserve terms', () => {
    const markup = renderToStaticMarkup(
      createElement(EquipmentDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Calibration');
    expect(markup).toContain('Calibration band');
    expect(markup).toContain('Engine hours');
    expect(markup).toContain('Trafficable');
    expect(markup).toContain('Reserve');
  });
});
