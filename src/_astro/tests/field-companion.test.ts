import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  CompanionRibbon,
  companionFields,
  GreenhouseBoard,
  greenhouseHouses,
} from '../src/components/game/field-desk.tsx';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#field-companion]]
function context(fields: readonly unknown[]): TurnContext {
  return {
    session: { day: 80, yearIndex: 0 },
    fields,
    tools: [],
  } as unknown as TurnContext;
}

function action(overrides: Partial<GameActionView>): GameActionView {
  return {
    id: 'graze',
    verb: 'crops',
    label: 'Graze cover crop',
    description: 'Graze standing cover with a ruminant herd',
    toolName: 'graze_cover_crop',
    propertyKeys: ['field_id', 'herd_id'],
    available: true,
    suggestedValues: {},
    targets: [],
    inputs: [],
    ...overrides,
  } as unknown as GameActionView;
}

function renderText(element: ReturnType<typeof createElement>): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window.document.body.textContent ?? '';
}

describe('field companion ribbon', () => {
  test('lists fields carrying a companion with their id', () => {
    expect(
      companionFields(
        context([
          { id: 'F-001', intercropCompanion: 'clover' },
          { id: 'F-002' },
          { fieldId: 'F-003', intercropCompanion: 'radish' },
        ]),
      ),
    ).toEqual([
      { fieldId: 'F-001', companionId: 'clover' },
      { fieldId: 'F-003', companionId: 'radish' },
    ]);
  });

  test('renders nothing without a companion field', () => {
    const element = createElement(CompanionRibbon, {
      context: context([{ id: 'F-002' }]),
      actions: [],
      onOpenAction: () => undefined,
    });
    const window = new Window();
    expect(renderToStaticMarkup(element as never).trim()).toBe('');
    window.close();
  });

  test('shows the companion and the grazing/termination actions', () => {
    const text = renderText(
      createElement(CompanionRibbon, {
        context: context([{ id: 'F-001', intercropCompanion: 'clover' }]),
        actions: [
          action({}),
          action({
            id: 'terminate',
            label: 'Terminate intercrop',
            toolName: 'terminate_intercrop',
          }),
          action({
            id: 'spray',
            label: 'Spray a field',
            toolName: 'spray_field',
          }),
        ],
        onOpenAction: () => undefined,
      }) as never,
    );
    expect(text).toContain('Companion cover');
    expect(text).toContain('Field F-001 · Clover companion');
    expect(text).toContain('Graze cover crop');
    expect(text).toContain('Terminate intercrop');
    expect(text).not.toContain('Spray a field');
    expect(text).toContain('Nitrogen credit settles');
  });
});

describe('greenhouse board', () => {
  test('reads climate fields and drops malformed houses', () => {
    const houses = greenhouseHouses({
      session: { day: 5, yearIndex: 0 },
      fields: [
        {
          id: 'F-010',
          greenhouse: {
            mode: 'vent',
            humidityPct: 82,
            targetHumidityPct: 70,
            setpointC: 22,
            degreeHours: 14.2,
            stickyCount: 24,
            beneficialReleases: 2,
            diseaseFactor: 1.3,
            enablingTool: 'manage_greenhouse action=beneficials',
          },
        },
        { id: 'F-011', greenhouse: { humidityPct: 'wet' } },
      ],
    } as unknown as TurnContext);
    expect(houses).toEqual([
      {
        fieldId: 'F-010',
        mode: 'vent',
        setpointC: 22,
        humidityPct: 82,
        targetHumidityPct: 70,
        degreeHours: 14.2,
        stickyCount: 24,
        beneficialReleases: 2,
        diseaseFactor: 1.3,
        enablingTool: 'manage_greenhouse action=beneficials',
      },
      { fieldId: 'F-011' },
    ]);
  });

  test('renders a house card with a humidity gauge and the greenhouse action', () => {
    const text = renderText(
      createElement(GreenhouseBoard, {
        context: context([
          {
            id: 'F-010',
            greenhouse: { mode: 'closed', humidityPct: 84, diseaseFactor: 1.4 },
          },
        ]),
        actions: [
          action({
            id: 'gh',
            label: 'Manage greenhouse',
            toolName: 'manage_greenhouse',
          }),
        ],
        onOpenAction: () => undefined,
      }) as never,
    );
    expect(text).toContain('Greenhouse houses');
    expect(text).toContain('F-010');
    expect(text).toContain('closed');
    expect(text).toContain('84%');
    expect(text).toContain('Disease factor ×1.4');
    expect(text).toContain('Manage greenhouse');
  });

  test('renders nothing without a greenhouse field', () => {
    const markup = renderToStaticMarkup(
      createElement(GreenhouseBoard, {
        context: context([{ id: 'F-002' }]),
        actions: [],
        onOpenAction: () => undefined,
      }) as never,
    );
    expect(markup.trim()).toBe('');
  });
});
