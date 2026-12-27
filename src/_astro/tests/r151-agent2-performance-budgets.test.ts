/** Round-151 agent-2 sweep: performance budgets in the run evidence card. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { RunReportView } from '../src/api/types.ts';
import { EvidenceCard } from '../src/components/play/evidence-card.tsx';

const base = {
  item: {
    runRef: 'run_0123456789abcdef',
    provider: 'test-provider',
    modelKey: 'test-model',
    runId: 'run-abc123',
    outcome: 'completed',
    hasResultCard: true,
    hasManifest: true,
    hasArchive: true,
  },
} as unknown as RunReportView;

describe('evidence card performance budgets', () => {
  test('renders the published guardrails with maxMs and description', () => {
    const report = {
      ...base,
      performanceBudgets: [
        {
          label: 'observation',
          maxMs: 25,
          description: 'agent observation build',
        },
        {
          label: 'tick',
          maxMs: 50,
          description: 'single 12-system tick',
          provisional: true,
        },
      ],
    } as RunReportView;
    const html = renderToStaticMarkup(
      createElement(EvidenceCard, { report }),
    );
    expect(html).toContain('Performance guardrails');
    expect(html).toContain('25 ms');
    expect(html).toContain('agent observation build');
    expect(html).toContain('provisional');
  });

  test('omits the section when no budgets are published', () => {
    const html = renderToStaticMarkup(
      createElement(EvidenceCard, { report: base }),
    );
    expect(html).not.toContain('Performance guardrails');
  });
});
