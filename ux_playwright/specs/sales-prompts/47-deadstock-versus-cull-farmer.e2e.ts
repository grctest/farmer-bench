import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Deadstock versus cull - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a mortality event card in the inbox; a
 * Deadstock card in the Herd screen; a Disposal action; a separate Cull card
 * for healthy animals; notices when the deadline nears.
 *
 * Analysis (Partially supported): the engine already separates deadstock from
 * cull - a dead animal cannot be sold, carries a 24-72 hour disposal window, a
 * late fine and a paid compost-or-render path - and the dashboard shows the
 * refusal, the gate chips and a raw Disposal slice, but there is no deadstock
 * card, compliance banner, countdown, guided dispose verb or paired inbox
 * contrast.
 *
 * Results (prompt_results/agent-sales-readiness-v2/47-deadstock-versus-cull-farmer):
 * pass with findings; findings 0 high, 0 medium, 3 low - the live cull sale
 * ignores a caller price instead of rejecting it (FB-47-01), the Night waste
 * inspection uses a fixed 0.5 carcass severity for the deadline (FB-47-02) and
 * the deadstock sale gate reads individual records only (FB-47-03).
 */
const prompt = loadPrompt('sales-prompts/47-deadstock-versus-cull-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The farm office with the Market desk open (where the Disposal slice sits). */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can tell deadstock from a cull without reading internal codes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: neither a deadstock card nor a cull card explains the difference in plain words - the only deadstock readout is a raw engine slice in the Market desk',
    );
    await expect(
      office.getByRole('region', { name: 'Deadstock card' }),
    ).toBeVisible();
  });

  test('Disposal is the only action offered on a dead animal, and attempting a sale gives an explicit refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the gate returns DEADSTOCK_NOT_SALEABLE with copy, but no dead-animal card exists with disposal as its only action, and the refusal is a generic outcome rather than a card that stays in the inbox',
    );
    await expect(
      office.getByRole('region', { name: 'Deadstock card' }),
    ).toBeVisible();
  });

  test('The deadline countdown and compliance state are visible at all times until disposed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: deadlineHours and daysSinceDeath are separate engine fields, the remaining hours are dropped in the herd projection, and no compliance chip is rendered',
    );
    await expect(office.getByText(/hours remaining/i)).toBeVisible();
  });

  test('An overdue disposal posts a fine and the card explains it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an overdue notice id is posted in the engine, but nothing flips a chip to red, posts the fine on a card or offers "Dispose now"',
    );
    await expect(office.getByText(/Overdue - a fine applies/)).toBeVisible();
  });

  test('A healthy cull can be sold through the separate cull path and settles cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no dedicated cull card or separate cull sale path from the herd screen - cull_livestock is one guided action with a stale quote',
    );
    await expect(office.getByRole('region', { name: 'Cull card' })).toBeVisible();
  });

  test('The deadstock path never posts revenue in any screen or journal line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no deadstock path is rendered to prove it posts only a cost - the server refuses a dead id but the Disposal slice shows engine fields, not a signed cost',
    );
    await expect(office.getByText(/disposal cost/i)).toBeVisible();
  });

  test('The two outcomes are distinguishable in the inbox at a glance.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no paired inbox card shows a disposal cost beside a cull sale revenue - the two engine slices sit in different places',
    );
    await expect(turns.getByText(/disposal/i)).toBeVisible();
  });

  test('No raw tool name, JSON or carcass id appears on the deadstock card, banner or cull card; the animal is named by tag and species.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('group', { name: /^Herd / }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no deadstock or cull card, and herds are identified by raw ids such as H-001 rather than tag and species',
    );
    await expect(office.getByText(/tag [A-Z0-9]+/)).toBeVisible();
  });

  test('The disposal method shows its cost and turnaround before selection, and the deadline and fine are visible before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    // Engine authority (stage 4): the disposal menu is render or compost;
    // anything else is refused with the method named.
    const { sessionId } = await createSession(page.request);
    try {
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'husbandry_task',
          args: { herdId: 'H-001', task: 'dispose', method: 'incinerate' },
        },
      ]);
      expect(refused.ok, 'an unknown disposal method is refused').toBe(false);
      expect(refused.results[0]?.code).toBe('VALIDATION_ERROR');
      expect(refused.results[0]?.details?.['method']).toBe('incinerate');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the dispose verb is not in the guided catalog and the Manual husbandry_task form does not show the $50 render / $15 compost costs (or compost eligibility) before submitting',
    );
    await expect(
      office.getByRole('radio', { name: /rendering/i }),
    ).toBeVisible();
  });

  test('The countdown is text as well as a bar, and the compliance state is a word plus color.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no countdown bar or text and no compliance word is rendered - the remaining hours never reach the frontend',
    );
    await expect(office.getByText('Compliant')).toBeVisible();
  });

  test('Disposal and the cull sale each end on their own in-dialog receipt, and the cull ticket reconciles to its quote.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: neither a disposal receipt nor a cull ticket exists - the generic receipt is shared and the cull payout is not a net key',
    );
    await expect(office.getByRole('button', { name: 'Done' })).toBeVisible();
  });

  test('A test names the no-revenue rule: no deadstock path posts a positive cash line in any screen or journal entry.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no player surface states or proves that deadstock never posts a positive cash line - only the server-side refusal enforces it',
    );
    await expect(office.getByText(/never posts revenue/i)).toBeVisible();
  });
});
