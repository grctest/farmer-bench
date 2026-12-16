import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Equipment winter lay-up farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk - a yard board of machine
 * tiles, a freeze countdown card, the lay-up dialog, the winter exposure log
 * and the spring start-up card. The lay-up dialog and the spring card carry
 * the depth.
 *
 * Analysis (Partially supported): `lay_up_machine` is a real, priced,
 * previewable tool and laid-up machines get a badge and a count, but the winter
 * strip describes irrigation frost protection rather than the yard, and there
 * is no yard board, lay-up dialog, receipt, winter log or spring card.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/equipment-winter-lay-up-farmer):
 * verdict Partially workable; findings 2 high, 4 medium, 3 low.
 */
const prompt = loadPrompt('environmental-prompts/46-equipment-winter-lay-up-farmer.md');

/** The Farm office dialog on the Equipment desk. */
async function openFleet(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('button', { name: 'Equipment', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The yard board shows idle, covered and lay-up state for every machine.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    const strip = office.getByText(/Winter lay-up:/);
    test.fail(
      (await strip.count()) === 0,
      'gap: no winterisation state is published for this run, so not even the laid-up count appears',
    );
    await expect(strip).toBeVisible();
    await expect(office.getByText(/Laid-up machines: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the lay-up line is a count plus raw ids; there is no per-machine yard tile with idle, covered or stored state - EWL-01 has the Night pass lay up and charge 8,500 c per machine automatically, and EWL-04 leaves the cover state unread',
    );
    await expect(office.getByText(/^(covered|stored|exposed)$/).first()).toBeVisible();
  });

  test('The freeze deadline is signalled with a countdown before it arrives.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    const deadline = office.getByText(/do it by day \d+/);
    test.fail(
      (await deadline.count()) === 0,
      'gap: no freeze deadline is published for this run, so there is no countdown to read',
    );
    await expect(deadline).toBeVisible();
    test.fail(
      true,
      'gap: the banner names a deadline day but no days-remaining countdown, and it does not name the freeze threshold - EWL-02 has the lay-up deadline calendar-only while cold damage is temperature-driven, so a sub-zero October night charges cold-soak while lay-up is inactive',
    );
    await expect(office.getByText(/first freeze in \d+ days/i)).toBeVisible();
  });

  test('Lay-up previews its fee and protection, posts a receipt, and cannot double-charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    await expect(office.getByText(/Winter lay-up:|Cold watch/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no lay-up dialog: no fee, cover choice or protection summary is previewed, no receipt posts, and no stored state disables a second charge - EWL-03 posts the Night fee with no cash guard, EWL-05 diverges on busy/out-of-service guards, and EWL-09 silently ignores the declared daysUntilFreeze/fuelLitres',
    );
    await expect(office.getByText(/lay-up receipt/i)).toBeVisible();
  });

  test('A machine left out shows its cold exposure honestly, including any engine cap.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: there is no winter exposure log attributing cold nights and condition loss to a machine left out, and no cap label - EWL-06 shows repeat exposure attenuates by max(0.1, 1/(1 + count*0.25)) with no published rule, and EWL-04 resumes cold-soak silently when a shed fails',
    );
    await expect(office.getByText(/cold nights/i)).toBeVisible();
  });

  test('Spring condition reflects the lay-up choice for each machine.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      "gap: there is no spring start-up card comparing each machine's condition with its lay-up choice - results stage 7 shows the persona lens is a static condition/resale rewrite, never a stored machine or a cold night",
    );
    await expect(office.getByText(/spring condition/i)).toBeVisible();
  });

  test('No raw tool name, JSON or machine id appears on a player surface; the lay-up dialog shows fee, cover and protection before commitment and ends in a receipt linked to the notice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: the laid-up machines are listed by raw record id in monospace, and there is no lay-up dialog with fee, cover and protection or a receipt linked to a notice; EWL-01 means the agent is not the one deciding the lay-up',
    );
    await expect(office.getByText(/what lay-up protects/i)).toBeVisible();
  });

  test('The fee is unit-labelled with tabular figures, days are whole numbers with the threshold named, and an unavailable spring condition is "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: no lay-up fee is shown anywhere; the freeze copy names a day but no threshold, and an absent spring condition is simply omitted rather than shown as unavailable - EWL-02 makes that day calendar-based, and EWL-07 prices two recovery paths differently (unlay 8,500 c vs free draw-out)',
    );
    await expect(office.getByText(/condition unavailable/i)).toBeVisible();
  });

  test('A machine already stored or in a job cannot be laid up from the dialog, and the disabled reason is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: there is no lay-up dialog, so an already-stored machine cannot be shown disabled with "already stored", nor a booked machine with "finish or cancel the job first"; EWL-05 also has the Night pass skip out-of-service machines the tool can store',
    );
    await expect(office.getByText(/already stored/i)).toBeVisible();
  });

  test('The yard board and lay-up dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openFleet(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no lay-up dialog; only the Equipment desk could be measured',
    );
    await expect(page.getByRole('dialog', { name: /lay-up/i })).toBeVisible();
  });

  test('A test names the behaviour: lay-up posts the fee once, the tile becomes stored, and the winter log attributes exposure to the machines left out.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openFleet(page);
    test.fail(
      true,
      'gap: no lay-up can be posted, no tile changes to stored, and no winter log attributes exposure to a machine left out; EWL-01 also means the automatic Night pass can charge the fee before the player decides',
    );
    await expect(office.getByText(/fee posted/i)).toBeVisible();
  });
});
