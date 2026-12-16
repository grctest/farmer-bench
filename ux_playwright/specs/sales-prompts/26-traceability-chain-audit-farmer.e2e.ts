import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Traceability chain audit - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Traceability card; a per-lot lineage
 * drawer; an audit report card; the sale preview's "buyer confidence" chip.
 *
 * Analysis (Partially supported): a lot's traceability flag is a real sale
 * gate, a record_chain_audit action exists, and the Chain desk draws hops only
 * from persisted carriers; but the Chain desk is a farm-wide failure-
 * propagation map, not a field-to-buyer custody lineage, and there is no
 * lineage drawer, audit report with fixable gaps, or residue outcome tied to a
 * lot's chain.
 *
 * Results (prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer):
 * works with gaps; findings 4 medium, 3 low - the chain audit is not year-scoped
 * (M1), record_chain_audit reports the requested status instead of the stored
 * one (M2), a failed residue result is permanent with a wrong repair hint (M3),
 * lineage has no effect on the primary grain sale (M4), one farm-global
 * traceable boolean ignores waivers (L1), the lineage boolean is unexplained
 * and keeps legacy string origins (L2), and duty evidence is timeless (L3).
 */
const prompt = loadPrompt('sales-prompts/26-traceability-chain-audit-farmer.md');

/** The farm office with one desk open. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every saleable lot shows a chain status the player can open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Chains');
    await expect(
      office.getByRole('heading', { name: 'Chain map' }),
    ).toBeVisible();
    // The map is honest that it holds no chain yet.
    await expect(
      office.getByText(/No chain yet\./),
    ).toBeVisible();
    // Engine authority (stage 1, stage 4): the audit report exists and is a
    // farm-global statement with per-duty rows.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const audit = await submitTurn(page.request, sessionId, [
        { name: 'get_chain_audit', args: {} },
      ]);
      expect(audit.ok, `the chain audit should read: ${audit.code}`).toBe(
        true,
      );
      const report = detailsOf(audit);
      expect(
        typeof report['traceable'],
        'the report publishes a traceable verdict',
      ).toBe('boolean');
      const summary = report['summary'] as { total: number };
      expect(summary.total, 'the report covers every lifecycle duty').toBeGreaterThan(
        0,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the Chain map tracks failure propagation, not a per-lot custody status - no saleable lot shows a three-state chain badge (Complete / Gap / Unaudited) that opens; L1 keeps one farm-global boolean that waivers never satisfy',
    );
    await expect(office.getByText(/chain status/i)).toBeVisible();
  });

  test('A custody gap is listed with what is missing, where and when.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Chains');
    await expect(office.getByText(/No chain yet\./)).toBeVisible();
    test.fail(
      true,
      'gap: a lot lineage is one optional boolean plus a provenance lot id - no gap row names a missing custody step with its place and day; L2 keeps the boolean unexplained and accepts legacy string origins',
    );
    await expect(office.getByText(/custody gap/i)).toBeVisible();
  });

  test('The player can repair a gap and re-audit without leaving the flow.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Chains');
    await expect(
      office.getByRole('heading', { name: 'Chain map' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: record_chain_audit is a blind form submit - there is no report row, no prefill from a gap and no re-audit showing the chain close; M3 also makes a failed residue result permanent and points at the wrong repair tool',
    );
    await expect(office.getByText(/re-audit/i)).toBeVisible();
  });

  test('The audit report is actionable and each finding links to a fix.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Chains');
    await expect(
      office.getByRole('heading', { name: 'Chain map' }),
    ).toBeVisible();
    // Engine authority (stage 2): the report is real, but the record tool
    // reports the requested status, not the one it stored.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const audit = await submitTurn(page.request, sessionId, [
        { name: 'get_chain_audit', args: {} },
      ]);
      const rows = detailsOf(audit)['rows'] as readonly Record<
        string,
        unknown
      >[];
      const first = rows[0];
      expect(first, 'the report has at least one duty row').toBeDefined();
      const recorded = await submitTurn(page.request, sessionId, [
        {
          name: 'record_chain_audit',
          args: {
            chainId: first?.['chainId'],
            dutyId: first?.['dutyId'],
            status: 'complete',
          },
        },
      ]);
      expect(recorded.ok, 'the record call answers').toBe(true);
      const receipt = detailsOf(recorded);
      const stored = receipt['record'] as Record<string, unknown> | null;
      expect(
        receipt['status'],
        'the tool reports the status it actually stored',
      ).toBe(stored?.['status']);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: get_chain_audit has no catalog entry and the credentials slice is a typed readout of counts - no report lists findings with a fix link; M2 makes record_chain_audit return the requested status while it stores missing, and M1 has no year scoping',
    );
    await expect(office.getByText(/audit report/i)).toBeVisible();
  });

  test('A complete chain visibly changes buyer acceptance or price compared with an untraced lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no buyer preview compares a complete chain with an untraced lot; the only chain signal is a blocked or open gate; M4 makes lineage irrelevant to the primary grain sale, which settles identically traced or untraced',
    );
    await expect(office.getByText(/untraced lot/i)).toBeVisible();
  });

  test('Residue outcomes show how lineage affected the result.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the residue result never says whether the lot lineage or the species-wide fallback probe was used, and no residue outcome is tied to a chain; stage 5 shows lineage only moves the 20% foreign-matter branch, never the 65% withdrawal residue branch',
    );
    await expect(office.getByText(/lineage/i).first()).toBeVisible();
  });

  test('A rejected lot keeps its report and offers a next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an outcome banner keeps the dialog open, but no chain-specific report or next valid action exists for a rejected lot; M3 leaves the failed residue result stamped on the lot with no retest or appeal',
    );
    await expect(office.getByText(/rejected lot/i)).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the lot and report.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByText('Farm journal')).toBeVisible();
    test.fail(
      true,
      'gap: no chain result is posted with links to both the lot and its report',
    );
    await expect(page.getByText(/links to the lot/i)).toBeVisible();
  });

  test('No raw tool name, custody record id or JSON appears on the timeline; ids are confined to a disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page, 'Chains');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the Chain map prints raw entity ids as visible text and has no evidence disclosure convention',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/custody record/i)).toBeVisible();
  });

  test("A custody step form defaults the place and handler from the lot's last known location and the assigned crew, and every date is bounded by the lot's timeline.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Chains');
    await expect(
      office.getByRole('heading', { name: 'Chain map' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no custody step form with a defaulted place and handler and a date bounded by the lot timeline',
    );
    await expect(office.getByText(/last known location/i)).toBeVisible();
  });

  test('The sale preview states confidence and rejection risk before commitment, and the audit ends on an in-dialog receipt with a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no sale preview shows a buyer-confidence chip or rejection risk, and no audit receipt exists',
    );
    await expect(office.getByText(/rejection risk/i)).toBeVisible();
  });

  test('The lineage drawer is axe-clean, has no horizontal overflow at 360 px, and closes on Escape with focus returning to the lot row.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page, 'Chains');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no lineage drawer - the Chain desk has no drawer semantics and no Escape focus return to a lot row',
    );
    await expect(page.getByRole('region', { name: /lineage/i })).toBeVisible();
  });

  test('A test names the gap behaviour: an unrecorded custody step renders as missing, never as complete.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Chains');
    await expect(office.getByText(/No chain yet\./)).toBeVisible();
    // Engine authority (stage 4): a duty with no record is reported missing,
    // not complete, so the report itself distinguishes the two.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const audit = await submitTurn(page.request, sessionId, [
        { name: 'get_chain_audit', args: {} },
      ]);
      const rows = detailsOf(audit)['rows'] as readonly Record<
        string,
        unknown
      >[];
      const unrecorded = rows.filter((row) => row['status'] === 'missing');
      expect(
        unrecorded.length,
        'a fresh farm has unrecorded duties',
      ).toBeGreaterThan(0);
      expect(
        unrecorded.every((row) => row['status'] !== 'complete'),
        'an unrecorded duty never reads complete',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the Chain map has no custody timeline, so a missing step cannot be told from a complete one; L3 lets duty evidence be timeless and entity-agnostic',
    );
    await expect(office.getByText(/missing custody step/i)).toBeVisible();
  });
});
