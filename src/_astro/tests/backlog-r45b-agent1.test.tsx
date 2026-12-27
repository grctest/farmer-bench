/** Round-45b: perennial desk reads the published care-window state. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { PowerPanel } from '../src/components/game/power-panel.tsx';
import { PerennialDesk } from '../src/components/game/perennial-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';
import {
  type BlockChoice,
  careWindowReadout,
} from '../src/game/perennial-plan.ts';
import { powerSeamReadout } from '../src/game/power-plan.ts';
import type { GameActionView } from '../src/game/types';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r45b-agent1]]
function careAction(
  toolName: string,
  label: string,
): GameActionView {
  return {
    id: toolName,
    toolName,
    label,
    description: label,
    available: true,
    propertyKeys: [],
    suggestedValues: {},
    targets: [],
    inputs: [],
  } as unknown as GameActionView;
}

const closedBlock: Record<string, string | number | boolean> = {
  fieldId: 'F-001',
  cropId: 'apple',
  ageYears: 3,
  pruneStartDay: 350,
  pruneEndDay: 70,
  pruneWindowOpen: false,
  pruneNextOpenDay: 350,
  pruneNextOpenYearIndex: 0,
  pruneDue: true,
  thinStartDay: 100,
  thinEndDay: 160,
  thinWindowOpen: true,
  thinNextOpenYearIndex: 0,
  thinDue: true,
};

function block(
  fields: Record<string, string | number | boolean>,
): BlockChoice {
  return { id: 'F-001', kind: 'perennialBlock', fields };
}

describe('perennial care window readout', () => {
  test('reads the published prune window state', () => {
    expect(careWindowReadout(block(closedBlock), 'prune')).toEqual({
      open: false,
      startDay: 350,
      endDay: 70,
      nextOpenDay: 350,
      nextOpenYearIndex: 0,
      due: true,
    });
  });

  test('prefers the open thin window over the closed prune window', () => {
    const thin = careWindowReadout(block(closedBlock), 'thin');
    expect(thin?.open).toBe(true);
    expect(thin?.nextOpenDay).toBeNull();
  });

  test('stays absent when the observation publishes no care window', () => {
    expect(careWindowReadout(block({}), 'prune')).toBeUndefined();
  });
});

describe('perennial desk care-window labels', () => {  test('labels a closed prune button with the next open day', () => {
    const html = renderToStaticMarkup(
      createElement(PerennialDesk, {
        context: {
          ...harnessContext(),
          fields: [
            {
              fieldId: 'F-001',
              id: 'F-001',
              acres: 12,
              perennialBlock: {
                ...closedBlock,
                fieldId: undefined,
                cropId: 'apple',
              },
            },
          ],
        } as unknown as TurnContext,
        detail: undefined,
        actions: [
          careAction('prune_perennial_block', 'Prune block'),
          careAction('thin_perennial_fruit', 'Thin fruit'),
        ],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Prune · opens day 350');
    expect(html).toContain('Thin · window open');
    expect(html).toContain(
      'Care window closed (days 350-70); prune opens day 350.',
    );
  });
});

describe('power panel grid export readout', () => {
  test('reads the engine export quote from the power seam', () => {
    const seam = powerSeamReadout({
      gridUp: true,
      outageDaysRemaining: 0,
      exportMeterKwh: 120,
      exportTariffCentsPerKwh: 8,
      exportCreditCents: 960,
      exportGridDown: false,
      exportedKwh: 40,
      exportCreditTotalCents: 320,
    });
    expect(seam?.exportMeterKwh).toBe(120);
    expect(seam?.exportTariffCentsPerKwh).toBe(8);
    expect(seam?.exportCreditCents).toBe(960);
    expect(seam?.exportedKwh).toBe(40);
    expect(seam?.exportCreditTotalCents).toBe(320);
  });

  test('keeps absent export fields undefined', () => {
    const seam = powerSeamReadout({
      gridUp: true,
      outageDaysRemaining: 0,
    });
    expect(seam?.exportMeterKwh).toBeUndefined();
    expect(seam?.exportCreditCents).toBeUndefined();
  });

  test('renders the metered export, tariff and credit due', () => {
    const html = renderToStaticMarkup(
      createElement(PowerPanel, {
        machines: [],
        records: [],
        powerSeam: {
          gridUp: true,
          outageDaysRemaining: 0,
          generatorFuelL: 100,
          generatorKw: 20,
          autoTransfer: true,
          installedAutomationLoadKw: 5,
          generatorReserveHours: 96,
          pausedAutomation: [],
          exportMeterKwh: 120,
          exportTariffCentsPerKwh: 8,
          exportCreditCents: 960,
          exportGridDown: false,
        },
      }),
    );
    expect(html).toContain('Grid export');
    expect(html).toContain('120 kWh');
    expect(html).toContain('8¢/kWh');
    expect(html).toContain('9.60');
  });
});
