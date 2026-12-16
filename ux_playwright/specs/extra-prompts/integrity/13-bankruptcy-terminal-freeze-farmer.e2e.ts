import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Bankruptcy terminal freeze farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the End of Season card, the Terminal banner,
 * the blocked-action notice, and the Integrity desk's Outcome Consistency
 * table.
 *
 * Analysis (Partially supported): Partially supported - bankruptcy is detected
 * from four named causes (`scoring.ts:1815-1838`), the dispatcher blocks
 * non-read-only calls and the clock freezes (`dispatcher.ts:1275-1296`,
 * `:1714-1725`, `phase-advance.ts:319-325`), and scoring resolves `bankrupt`
 * over any caller outcome (`scoring.ts:1327-1329`), but the Guided Farm shows
 * a generic status and a recap titled "Season complete" with a rank fanfare -
 * there is no terminal banner, plain-language reason, blocked-action card,
 * three-way outcome table, override probe or terminal report.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/bankruptcy-terminal-freeze):
 * Partial pass; the bankruptcy decision has one shared authority and a
 * caller-supplied completed outcome is overridden, but the terminated-call
 * guard is bypassable by get_advice (BF-01); findings 1 high (BF-01),
 * 2 medium (BF-02 snapshot NAV, BF-03 reason hidden), 2 low (BF-04 guard
 * precedence, BF-05 credit/lender views).
 */
const prompt = loadPrompt('extra-prompts/integrity/13-bankruptcy-terminal-freeze-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The bankruptcy reason is shown in plain language at the terminal moment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Bankruptcy', { exact: true })).toBeVisible();
    // A fresh scored farm is solvent, so the card names the engine check.
    await expect(
      office.getByText(/No bankruptcy reason for the current state/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a bankruptcy state cannot be reached on a fresh scored farm, so the reason display cannot be exercised; the card publishes no terminal banner, loan or shortfall sentence, only the title-cased reason code',
    );
    await expect(office.getByText(/cash was short by/)).toBeVisible();
  });

  test('Settlement calls cannot change cash or ledger after bankruptcy.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    // Results (stage 3): the engine freezes a bankrupt run (facade.ts:340-342)
    // - but BF-01 shows the paid get_advice tool slips past the name-prefix
    // terminated-call guard and can still move cash in M/A/E.
    test.fail(
      true,
      'gap: no terminal state is reachable in this run, so the post-bankruptcy settlement guard cannot be observed; no disabled control carries a reason',
    );
    await expect(office.getByText(/settlement is closed/)).toBeVisible();
  });

  test('The snapshot, dispatcher and scoring outcomes agree.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Bankruptcy', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no outcome consistency table compares the snapshot, dispatcher and scoring outcomes; the session status maps bankruptcy and horizon completion to the same "completed"',
    );
    await expect(
      office.getByRole('heading', { name: 'Outcome consistency' }),
    ).toBeVisible();
  });

  test('A caller-supplied "completed" outcome cannot override bankruptcy.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Bankruptcy', { exact: true })).toBeVisible();
    // Results (stage 6): scoreFarmRun forces bankrupt over any caller outcome
    // (scoring.ts:1326-1329; tests/unit/scoring/nav-basis.test.ts:44-56).
    test.fail(
      true,
      'gap: there is no override probe, so a supplied "completed" outcome is never shown beside the resolved one',
    );
    await expect(office.getByText(/resolved bankrupt/)).toBeVisible();
  });

  test('An unavailable outcome says "unavailable", never "completed".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Bankruptcy', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the terminal outcome has no unavailable state; a missing outcome would read as "No bankruptcy reason", closer to completed than to unavailable',
    );
    await expect(office.getByText(/outcome unavailable/)).toBeVisible();
  });

  test('The terminal banner names the reason, the loan and the shortfall in one sentence, on the day it happens.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Bankruptcy', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no terminal banner exists; the bankruptcy card prints the engine reason only and never the loan or shortfall in one sentence',
    );
    await expect(office.getByText(/Season ended: bankruptcy/)).toBeVisible();
  });

  test('Every settlement control after the terminal moment is disabled with a visible reason and moves no numbers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: no settlement control carries a terminal reason because no terminal state exists in this run',
    );
    await expect(office.getByText(/Season is over/)).toBeVisible();
  });

  test('The outcome table shows snapshot, dispatcher and scoring side by side with a worded agreement verdict.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Bankruptcy', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no outcome table with snapshot, dispatcher and scoring rows, and no agreement verdict in words',
    );
    await expect(office.getByText(/three views agree/)).toBeVisible();
  });

  test('The override probe shows the supplied "completed" beside the resolved bankrupt outcome and names the winner.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Bankruptcy', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no override probe exists, so the supplied outcome and the resolved outcome are never shown side by side',
    );
    await expect(office.getByText(/names the winner/)).toBeVisible();
  });

  test('A test would fail if a settlement changed cash after bankruptcy.', async ({
    page,
  }) => {
    await startFarm(page);
    // Results (stage 1): get_insolvency_status is the dedicated read of the
    // shared bankruptcy authority and stays callable while solvent.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_insolvency_status', args: {} },
      ]);
      expect(status.ok, 'the insolvency read is available while solvent').toBe(
        true,
      );
      expect(
        JSON.stringify(status),
        'the read publishes the insolvency verdict',
      ).toMatch(/insolvent/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /^Try it/ })).toBeVisible();
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', {
      name: 'Try it - integrity probes',
    });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Gate', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe settles after a terminal state; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(
      drawer.getByText(/settlement changed cash after bankruptcy/),
    ).toBeVisible();
  });
});
