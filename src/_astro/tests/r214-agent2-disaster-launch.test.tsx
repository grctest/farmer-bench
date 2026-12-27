/** Round-214 agent-2 sweep: disaster board launch buttons for claim, aid and response tools. */
import { describe, expect, test } from 'bun:test';
import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { disasterRecoveryView } from '../../farmbench/engine/disaster-recovery-view.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { TurnContext } from '../src/api/types.ts';
import { DisasterDesk } from '../src/components/game/disaster-desk.tsx';

const catalog = await loadCatalogBundle();

const actions = [
  {
    id: 'file',
    toolName: 'file_disaster_aid_documents',
    label: 'File aid documents',
    description: 'File the aid documents',
    available: true,
    propertyKeys: [],
  },
  {
    id: 'claim',
    toolName: 'claim_disaster_aid',
    label: 'Claim disaster aid',
    description: 'Claim the aid',
    available: false,
    reason: 'needs a filed loss',
    propertyKeys: [],
  },
  {
    id: 'respond',
    toolName: 'respond_to_incident',
    label: 'Respond to incident',
    description: 'Respond to the incident',
    available: true,
    propertyKeys: [],
  },
] as unknown as ComponentProps<typeof DisasterDesk>['actions'];

describe('disaster board launch buttons', () => {
  test('renders the claim, aid and response actions from DeskProps', () => {
    const view = disasterRecoveryView(buildStartingState(catalog));
    const context = { desks: { disaster: view } } as unknown as TurnContext;
    const text = renderToStaticMarkup(
      createElement(DisasterDesk, {
        context,
        actions,
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    );
    expect(text).toContain('Disaster actions');
    expect(text).toContain('File aid documents');
    expect(text).toContain('Claim disaster aid');
    expect(text).toContain('Respond to incident');
  });
});
