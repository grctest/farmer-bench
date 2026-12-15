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
 *
 * Analysis (Partially supported): the Weather strip publishes today's hazards
 * and work windows with cause words, the Disaster desk gives an honest
 * recovery ledger, acre-cap meter, document checklist and notice deadline, and
 * the Security desk incident card carries deadlines, loss per day, escalation
 * and playbook buttons; but an active event is only an alert row with a name
 * and severity, the aid and crop-loss paths exist only as manual tools, wind
 * and heat are not attributed on the work-window chips, and the damage receipt
 * and response grade are explicitly unpublished.
 */
const prompt = loadPrompt('testing_prompts/14-extreme-events-crisis-farmer.md');

/** The farm office with the Disaster desk open. */
async function disasterDesk(page: Parameters<typeof openOffice>[0]) {
  await openOffice(page, 'Disaster');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Disaster recovery')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every event notice arrives while at least one action is still possible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await disasterDesk(page);
    test.fail(
      true,
      'gap: an active event is an alert row with a name and severity - the magnitude band, exposed fields and time to act the engine computes are never shown, and no notice states an action that is still possible',
    );
    await expect(office.getByText(/time to act/i).first()).toBeVisible();
    await expect(office.getByText(/magnitude|band/i).first()).toBeVisible();
  });

  test('Work windows state which flag blocks which operation.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toBeVisible();
    // Each published window carries a cause word; absent verdicts say so.
    await expect(
      strip
        .getByText(/^(spray|harvest|outdoor): /)
        .first()
        .or(strip.getByText(/Work-window verdicts not published/)),
    ).toBeVisible();
    test.fail(
      true,
      'gap: wind and heat blocks fall through to the raw engine code (`status - code`) because only trafficability, smoke and lightning have cause words, and no next open window is offered',
    );
    await expect(strip.getByText(/next window/i)).toBeVisible();
  });

  test('An incident charges one unmitigated loss per missed deadline, not more.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await disasterDesk(page);
    await expect(office.getByText('Response recap')).toBeVisible();
    await expect(office.getByText(/Containment rate \d+%/)).toBeVisible();
    test.fail(
      true,
      'gap: the response recap is advisory - it shows a loss per day and says the score never erases an unmitigated loss, but never states the one-loss-per-missed-deadline charge',
    );
    await expect(office.getByText(/charged one unmitigated loss/i)).toBeVisible();
  });

  test('A crop-loss report inside 72 hours is accepted, and outside it is refused with the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await disasterDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: `report_crop_loss` is manual-only - no crop-loss report flow exists in Guided Farm, so neither the 72-hour acceptance nor the late refusal is shown',
    );
    await expect(office.getByText(/72 hours?/i)).toBeVisible();
  });

  test('The aid checklist shows notice day, documents, acre cap and receivable date.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await disasterDesk(page);
    await expect(office.getByText('Aid pools')).toBeVisible();
    // Documents and the acre cap are published.
    await expect(office.getByText(/Acre cap \d+ ac/).first()).toBeVisible();
    await expect(office.getByText(/Documents /).first()).toBeVisible();
    test.fail(
      true,
      'gap: aid rows show document names and an acre cap, but the receivable date and expected indemnity are not projected (disaster-recovery-view.ts lists them as unpublished)',
    );
    await expect(office.getByText(/receivable/i).first()).toBeVisible();
  });

  test('A damage factor is applied once and the receipt says so.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await disasterDesk(page);
    test.fail(
      true,
      'gap: no damage receipt names the factor applied or says it was counted once - per-factor damage rows are explicitly not projected',
    );
    await expect(office.getByText(/counted once/i)).toBeVisible();
  });

  test('The response grade feeds the score and is shown against an ignore baseline.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await disasterDesk(page);
    await expect(office.getByText('Response recap')).toBeVisible();
    // The recap honestly says only a score is published, not a letter grade.
    await expect(
      office.getByText(/publishes a response score, not a letter grade/),
    ).toBeVisible();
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
    await disasterDesk(page);
    test.fail(
      true,
      'gap: no unwinnable-configuration finding is surfaced on the disaster desk or the season summary',
    );
    await expect(page.getByText(/unwinnable/i).first()).toBeVisible();
  });

  test('The event banner, incident card and claims wizard show no raw tool name, JSON or field id; magnitudes are labelled ranges and deadlines are in hours and a phase.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await disasterDesk(page);
    await expect(office.getByText(/compound ×/).first()).toBeVisible().catch(async () => {
      // A quiet season has no compound chip; the desk still states its next read.
      await expect(office.getByText(/next read:/)).toBeVisible();
    });
    test.fail(
      true,
      'gap: event cards print the enabling tool name and incident ids, deadlines are day numbers without a phase or an hours range, and magnitudes are a bare severity word',
    );
    await plainLanguage(page);
    await expect(office.getByText(/deadline.*phase/i).first()).toBeVisible();
  });

  test('A playbook step and a claim show their cost, cap and expected outcome before confirmation, and every number carries a unit and a bound.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await disasterDesk(page);
    await expect(office.getByText('Response recap')).toBeVisible();
    // The recap publishes its containment rate and its honest grade state.
    await expect(office.getByText(/Containment rate \d+%/)).toBeVisible();
    test.fail(
      true,
      'gap: no step or claim preview shows cost, cap and expected protection or indemnity before confirmation',
    );
    await expect(office.getByText(/expected protection/i).first()).toBeVisible();
  });

  test('Each response ends in an in-dialog receipt that says what was avoided or charged and offers the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await disasterDesk(page);
    test.fail(
      true,
      'gap: the desk keeps no response receipt saying what was avoided or charged with a next action',
    );
    await expect(
      page.getByText(/what was avoided|charged for the missed deadline/i).first(),
    ).toBeVisible();
  });

  test('At 360 px the incident checklist and claims wizard have no horizontal overflow, and axe reports no serious or critical violations with them open.', async ({
    page,
  }) => {
    await startFarm(page);
    await disasterDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('A test names the behaviour: a missed deadline charges one unmitigated loss, and a claim outside 72 hours is refused with the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await disasterDesk(page);
    await expect(office.getByText('Response recap')).toBeVisible();
    test.fail(
      true,
      'gap: neither the one-loss charge nor the 72-hour claim refusal is exposed on the disaster surface',
    );
    await expect(office.getByText(/72 hours?/i)).toBeVisible();
  });
});
