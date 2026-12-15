import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Flood waterlogging farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field desk with a Water tab - pond depth
 * card, drainage card, trafficability reason; a Flood incident card with
 * playbook actions; the Replant or write-off dialog; the Plan queue showing
 * blocked orders; and the season recap's flood panel.
 *
 * Analysis (Partially supported): Partially supported - pond depth, pore
 * space, tile state, drainage rate, retention and trafficability are projected
 * and tabled on the Water desk, and a flood incident with its playbook
 * remainder is typed and shown on the Security desk; but there is no pond card
 * with days underwater or a crop-tolerance band, no reopen estimate, no flood
 * incident on the field or water surface, no blocked-order grouping under the
 * pond, and no replant-versus-write-off comparison.
 */
const prompt = loadPrompt('environmental-prompts/06-flood-waterlogging-farmer.md');

/** The Field desk of the Farm office. */
async function fieldDesk(page: Page) {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field desk', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Pond depth, days ponded and the trafficability reason are visible on a blocked field.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByText(/No ponding reported\.|(Recorded|Modelled) ponding \d/),
    ).toBeVisible();
    await expect(office.getByText(/trafficable/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk shows ponding depth and trafficability, but there is no days-ponded count (or "not tracked" state), no crop-tolerance band, and the trafficability reason only appears once the field is blocked',
    );
    await expect(office.getByText(/days ponded|not tracked/i)).toBeVisible();
  });

  test('Prolonged rain visibly pauses a work order, and drainage visibly reopens the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: no order-pause or field-reopen sequence is shown - the Field desk only reports the current ponding state and no reopen estimate is published',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/order paused|field reopened/i)).toBeVisible();
  });

  test('A flood incident exposes response options with their effects and costs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Security');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Flood watch')).toBeVisible();
    await expect(office.getByText(/Rain today/)).toBeVisible();
    await expect(office.getByText(/Active flood incidents/)).toBeVisible();
    test.fail(
      true,
      'gap: the incident lives on the Security desk as an id with a severity and a loss per day - no field or water surface shows it, and its playbook actions never expose their effects on ponding, crop and cost',
    );
    await expect(office.getByText(/pond change/i)).toBeVisible();
  });

  test('Replant and write-off are compared with cost, window and expected stand before confirming.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: there is no replant or write-off dialog, so the two paths are never compared with cost, window or expected stand',
    );
    await expect(
      page.getByRole('dialog', { name: /Replant or write off/ }),
    ).toBeVisible();
  });

  test('Any pond or reopen value the engine does not publish shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // Provenance is already honest: the board says Recorded or Modelled.
    await expect(
      office.getByText(/No ponding reported\.|(Recorded|Modelled) ponding \d/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no reopen estimate exists at all, so the "reopen estimate unavailable" state the prompt requires cannot be shown',
    );
    await expect(office.getByText(/reopen estimate unavailable/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the Water tab or decision dialog; field, machine and operator are named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk lists the field as the raw engine id F-001, and there is no Water tab or decision dialog naming a machine and operator',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('Pond depth is mm, costs are in the farm\'s currency, and the reopen day is marked "est." or "unavailable".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(office.getByText(/Season rain .* mm/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no reopen day is shown at all, so it carries neither "est." nor "unavailable", and no pond-related cost is shown in currency',
    );
    await expect(office.getByText(/reopen.*(est\.|unavailable)/i)).toBeVisible();
  });

  test('The replant vs write-off dialog shows both paths\' cost, window and expected stand before Confirm, and ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: no replant vs write-off dialog and no receipt - neither path shows cost, window or expected stand',
    );
    await expect(
      page.getByRole('dialog', { name: /Replant or write off/ }),
    ).toBeVisible();
  });

  test('A disabled Replant explains itself, and Escape closes the dialog back to the pond card.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: there is no Replant control to disable with a reason and no pond card to return focus to',
    );
    await expect(page.getByRole('button', { name: /^Replant/ })).toBeVisible();
    await expect(page.getByText(/still ponded - reopen est\./i)).toBeVisible();
  });

  test('A test names the behaviour: rain pauses an order, a drainage task reopens the field, and the recap keeps the write-off loss.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(recap.getByRole('heading', { name: 'Summary' })).toBeVisible();
    test.fail(
      true,
      'gap: rain-driven pauses and drainage reopen have no queue surface, and the recap has no flood panel that keeps a write-off loss',
    );
    await expect(recap.getByText(/write-off loss/i)).toBeVisible();
    await expect(recap.getByText(/ponded field-days/i)).toBeVisible();
  });
});
