import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Incident-command responder farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Incident board on the farmstead map with
 * an active-incident card, a playbook drawer, a crew strip, a containment
 * gauge, a deadline countdown and a post-incident report; urgent suggestion
 * cards; journal and inbox entries for every action and overdue charge.
 *
 * Analysis (Partially supported): the Security desk's Incidents card already
 * lists each case with severity, deadline, loss per day and playbook buttons
 * that carry their cost, and the Disaster desk keeps an advisory response
 * recap, but there is no containment gauge, no response preview, no crew
 * strip, no charged-versus-estimated overdue panel, no report card with a
 * repair list and no drill.
 */
const prompt = loadPrompt('scenario-prompts/113-incident-command-responder-farmer.md');

/** The farm office dialog opened on a desk tab. */
async function officeOn(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Only documented incident kinds open a case, and each kind has distinct playbook steps and costs.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Security');
    await expect(office.getByText('Incidents', { exact: true })).toBeVisible();
    await expect(office.getByText(/No open incidents/)).toBeVisible();
    // There is never a generic "fix it" button: steps are named actions.
    await expect(
      office.getByRole('button', { name: /^Fix it$/ }),
    ).toHaveCount(0);
  });

  test('Each playbook step is consumed once and the remaining count updates.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Security');
    await expect(office.getByText(/No open incidents/)).toBeVisible();
    test.fail(
      true,
      'gap: a completed step is not struck through on the card and the remaining count is never shown - the duplicate is prevented only by a generic engine error',
    );
    await expect(office.getByText(/remaining actions/i)).toBeVisible();
  });

  test('The deadline and its consequence are visible before it lapses.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Security');
    // The card explains that incidents come from the engine with a playbook.
    await expect(
      office.getByText(/engine opens one when a hazard event needs a playbook response/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no incident open, nothing shows a deadline countdown and its consequence together; the per-case countdown exists only inside an incident row',
    );
    await expect(office.getByText(/hours? to deadline|days? left/i).first()).toBeVisible();
  });

  test('An overdue day posts the published charge once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Security');
    await expect(office.getByText('Incidents', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the Night charge is engine-side only - no overdue panel shows the published per-day charge as charged beside an estimated compounding loss',
    );
    await expect(office.getByText(/charged/i).first()).toBeVisible();
    await expect(office.getByText(/estimated/i).first()).toBeVisible();
  });

  test('Containment changes a real loss or damage value, not only a label.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Security');
    await expect(office.getByText('Incidents', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the per-incident containment fraction the engine computes is not shown - only a response score percentage, and no gauge connects containment to the loss figure',
    );
    await expect(office.getByText(/containment/i).first()).toBeVisible();
  });

  test('The advisory grade is labelled as such unless a matching ledger line exists.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Disaster');
    await expect(office.getByText('Response recap', { exact: true })).toBeVisible();
    await expect(office.getByText('advisory', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/Advisory - no payment and no loss removed/),
    ).toBeVisible();
    await expect(office.getByText(/Containment rate/)).toBeVisible();
    await expect(
      office.getByText(/publishes a response score, not a letter grade/),
    ).toBeVisible();
  });

  test('Any value the engine does not publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Disaster');
    // The recap marks the missing grade instead of inventing one.
    await expect(office.getByText('Not published').first()).toBeVisible();
    await expect(
      office.getByText(/never mints cash and never erases an unmitigated loss/),
    ).toBeVisible();
  });

  test('No tool name, JSON or incident id on the board; the case reads "Barn fire - hay loft".', async ({
    page,
  }) => {
    await startFarm(page);
    await officeOn(page, 'Security');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: an incident is identified by its id and event id in monospace, never by a kind-and-place name like "Barn fire - hay loft"',
    );
    await expect(page.getByText(/Barn fire - hay loft/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: hands within those available, hours within the shift, dollars and containment %, with the cheapest effective step defaulted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Disaster');
    await expect(office.getByText(/Containment rate/)).toBeVisible();
    // The containment figure is unit-labelled as a percentage.
    await expect(office.getByText(/\d+%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no hands, hours or cheapest-effective-step default exist on the board - there is no response form with bounded inputs',
    );
    await expect(office.getByText(/hands available/i)).toBeVisible();
  });

  test('The deal is visible before commitment: cost, hands, time, estimated containment gain and the loss if the step waits.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Security');
    await expect(office.getByText('Incidents', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: a playbook button jumps straight to the generic action form - no preview shows hands, time, estimated containment gain or the next-day loss',
    );
    await expect(office.getByText(/estimated containment gain/i)).toBeVisible();
  });

  test('Each step is consumed once and the overdue charge posts once, with the report in-dialog and the grade labelled advisory.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeOn(page, 'Security');
    await expect(office.getByText('Incidents', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no post-incident report card with timeline, damage and repair list, and no in-dialog closure receipt with the advisory grade',
    );
    await expect(office.getByText(/post-incident report/i)).toBeVisible();
    await expect(office.getByText(/advisory/i).first()).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names the duplicate-response guard.', async ({
    page,
  }) => {
    await startFarm(page);
    await officeOn(page, 'Security');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the duplicate-response guard is engine-only with no visible strike-through, and the Security desk has not been shown axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/duplicate/i).first()).toBeVisible();
  });
});
