import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Extreme-events / compound-disaster crisis farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Weather strip (event banner, work-window
 * flags), the Alerts inbox (notices), the Incident desk (open incidents,
 * playbook steps, deadlines), the Claims wizard, and the season summary's
 * event-response grade.
 */
const prompt = loadPrompt('testing_prompts/14-extreme-events-crisis-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every event notice arrives while at least one action is still possible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: no event notice shows a time to act in hours and phase while an action is still possible',
    );
    await expect(office.getByText(/time to act/i).first()).toBeVisible();
  });

  test('Work windows state which flag blocks which operation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk')).toBeVisible();
    test.fail(
      true,
      'gap: no work-window strip lists each operation with the flag (smoke, lightning, wind, heat) that blocks it',
    );
    await expect(
      office.getByText(/spraying.*blocked.*(lightning|wind|smoke|heat)/i),
    ).toBeVisible();
  });

  test('An incident charges one unmitigated loss per missed deadline, not more.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Response recap')).toBeVisible();
    test.fail(
      true,
      'gap: the response recap is advisory and never shows the charge for a missed deadline',
    );
    await expect(office.getByText(/charged one unmitigated loss/i)).toBeVisible();
  });

  test('A crop-loss report inside 72 hours is accepted, and outside it is refused with the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: no crop-loss report flow exists, so neither the 72-hour acceptance nor the late refusal is shown',
    );
    await expect(office.getByText(/72 hours?/i)).toBeVisible();
  });

  test('The aid checklist shows notice day, documents, acre cap and receivable date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: aid rows show document names and an acre cap but no notice day and no receivable date',
    );
    await expect(office.getByText(/receivable/i)).toBeVisible();
  });

  test('A damage factor is applied once and the receipt says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: no damage receipt names the factor applied or says it was counted once',
    );
    await expect(office.getByText(/counted once/i)).toBeVisible();
  });

  test('The response grade feeds the score and is shown against an ignore baseline.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Response recap')).toBeVisible();
    await expect(office.getByText(/grade/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the recap is advisory, publishes no letter grade and shows no ignore-everything baseline',
    );
    await expect(office.getByText(/ignore.*baseline/i)).toBeVisible();
  });

  test('An unwinnable configuration is reported as a finding, not hidden.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: no unwinnable-configuration finding is surfaced on the disaster or season summary surface',
    );
    await expect(office.getByText(/unwinnable/i)).toBeVisible();
  });

  test('The event banner, incident card and claims wizard show no raw tool name, JSON or field id; magnitudes are labelled ranges and deadlines are in hours and a phase.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: event cards print the enabling tool name and incident ids, and deadlines are day numbers without a phase or an hours range',
    );
    await expect(office.getByText(/deadline.*phase/i).first()).toBeVisible();
  });

  test('A playbook step and a claim show their cost, cap and expected outcome before confirmation, and every number carries a unit and a bound.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Response recap')).toBeVisible();
    test.fail(
      true,
      'gap: no step or claim preview shows cost, cap and expected protection or indemnity before confirmation',
    );
    await expect(
      office.getByText(/expected (protection|indemnity)/i).first(),
    ).toBeVisible();
  });

  test('Each response ends in an in-dialog receipt that says what was avoided or charged and offers the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: the desk keeps no response receipt saying what was avoided or charged with a next action',
    );
    await expect(office.getByText(/receipt/i).first()).toBeVisible();
  });

  test('At 360 px the incident checklist and claims wizard have no horizontal overflow, and axe reports no serious or critical violations with them open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('A test names the behaviour: a missed deadline charges one unmitigated loss, and a claim outside 72 hours is refused with the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Response recap')).toBeVisible();
    test.fail(
      true,
      'gap: neither the one-loss charge nor the 72-hour claim refusal is exposed on the disaster surface',
    );
    await expect(office.getByText(/72 hours?/i)).toBeVisible();
  });
});
