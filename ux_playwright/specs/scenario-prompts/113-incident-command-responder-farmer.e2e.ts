import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Incident-command responder farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Incident board on the farmstead map with
 * an active-incident card, a playbook drawer, a crew strip, a containment
 * gauge, a deadline countdown and a post-incident report; urgent suggestion
 * cards; journal and inbox entries for every action and overdue charge.
 */
const prompt = loadPrompt('scenario-prompts/113-incident-command-responder-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Only documented incident kinds open a case, and each kind has distinct playbook steps and costs.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Disaster desk lists incidents and a response recap, but there is no playbook drawer with distinct steps and costs per incident kind',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/playbook/i)).toBeVisible();
  });

  test('Each playbook step is consumed once and the remaining count updates.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the recap lists remaining actions but there is no playbook step that can be consumed, so the once-only guard cannot be exercised',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/already complete/i)).toBeVisible();
  });

  test('The deadline and its consequence are visible before it lapses.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the recap shows a deadline day and a per-day loss, but no countdown warns of the consequence before the deadline lapses',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/before the deadline/i)).toBeVisible();
  });

  test('An overdue day posts the published charge once.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no overdue panel separating the published per-day charge from the compounding estimate, and no once-only posting guard',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/overdue charge/i)).toBeVisible();
  });

  test('Containment changes a real loss or damage value, not only a label.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: containment is reported as an advisory percentage that explicitly never erases an unmitigated loss; it does not change a loss or damage value',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Containment rate/)).toBeVisible();
    await expect(office.getByText(/contained loss/i)).toBeVisible();
  });

  test('The advisory grade is labelled as such unless a matching ledger line exists.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the response recap labels itself advisory but shows no matching ledger line per incident, so the exception cannot be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/not a cash result/i)).toBeVisible();
  });

  test('Any value the engine does not publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk's honest label is "Not published"; either word is accepted as
    // long as a missing value is marked rather than guessed.
    await expect(
      office.getByText(/Not published|unavailable/).first(),
    ).toBeVisible();
  });

  test('No tool name, JSON or incident id on the board; the case reads "Barn fire - hay loft".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: incidents are headed by a raw id in monospace and never as "Barn fire - hay loft" with a human place',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Barn fire - hay loft/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: hands within those available, hours within the shift, dollars and containment %, with the cheapest effective step defaulted.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no response form bounding hands and hours or defaulting the cheapest effective step; only a recap percentage is shown',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cheapest effective step/i)).toBeVisible();
  });

  test('The deal is visible before commitment: cost, hands, time, estimated containment gain and the loss if the step waits.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no response preview shows cost, hands, time, estimated containment gain and the loss if the step waits',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/estimated containment gain/i)).toBeVisible();
  });

  test('Each step is consumed once and the overdue charge posts once, with the report in-dialog and the grade labelled advisory.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no post-incident report card in the dialog with a once-only step and overdue charge guard',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/report card/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names the duplicate-response guard.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no playbook response form, so the duplicate-response guard cannot be named in a 360 px and axe test',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/duplicate response/i)).toBeVisible();
  });
});
