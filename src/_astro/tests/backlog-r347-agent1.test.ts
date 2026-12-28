/** Round-347: decision trace shows rolledBack and dedupeOutcome on calls. */
import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  buildRoundTrace,
  DecisionTracePanel,
} from '../src/components/game/decision-trace-panel.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r347-agent1]]
describe('decision trace rolled-back markers', () => {
  test('carries rolledBack and dedupeOutcome into the round call', () => {
    const rounds = buildRoundTrace([
      {
        round: 1,
        tick: 10,
        toolCalls: ['spray_field'],
        rolledBack: true,
        dedupeOutcome: 'cached',
      },
    ]);
    expect(rounds).toHaveLength(1);
    expect(rounds[0]?.calls[0]?.rolledBack).toBe(true);
    expect(rounds[0]?.calls[0]?.dedupeOutcome).toBe('cached');
  });

  test('renders rolled-back and dedupe badges in the panel', () => {
    const window = new Window();
    window.document.body.innerHTML = renderToStaticMarkup(
      createElement(DecisionTracePanel, {
        entries: [
          {
            round: 1,
            tick: 10,
            toolCalls: ['spray_field'],
            rolledBack: true,
            dedupeOutcome: 'conflict',
          },
        ],
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('rolled back');
    expect(text).toContain('dedupe: conflict');
  });
});
