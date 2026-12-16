import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: guardian dogs - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk working-dog page, the yard
 * card, the walk card, the guardian assignment card, the predation card, and
 * the bite-liability card.
 *
 * Analysis (Partially supported): a guardian-dog herd gets a Protection tab
 * with the predation band, protection share and recovery steps, a
 * species-chore card for the walk, yard repair and yard water, and the herd
 * page correctly withholds every sale verb, but the yard state, walk freshness,
 * guardian assignment, predator controls and bite liability have no guided
 * card, and manage_predation is Manual-only.
 *
 * Results (prompt_results/consequences/animals/08-guardian-dogs): overall
 * Partially functional; gates 2-3, 5 and 9 pass (1, 4, 6, 7 and 10 with
 * caveats; 8 partial); findings 1 high, 4 medium, 3 low - a range-housed
 * guardian with no structure is permanently unprotectable (GD-01), the bite
 * readout and the Night poster use different triggers (GD-02) and a working dog
 * can still be sold as live head (GD-05).
 */
const prompt = loadPrompt('consequences/animals/08-guardian-dogs.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A dog with a stale walk provides zero cover and the UI says so.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The herd-work card is the closest published dog-work surface, and the
    // species chore card lists the walk.
    await expect(office.getByText('Herd work')).toBeVisible();
    await expect(office.getByText(/Fridge .*°C/)).toBeVisible();
    test.fail(
      true,
      'gap: GD-04/GD-06 - walk freshness is never projected: the player sees the aggregate protection share without the walk stamp or days of cover, one GUARDIAN_WALK_STALE code hides the yard/water prerequisites, and a walk pays no credit unless the dog already has its own predation seam',
    );
    await expect(office.getByText(/stale walk/i)).toBeVisible();
    await expect(office.getByText(/cover/i).first()).toBeVisible();
  });

  test('A bad yard fails closed and penalizes welfare.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText(/Welfare parts:/)).toBeVisible();
    test.fail(
      true,
      'gap: GD-01 (High) - yardSiting (secured, sheltered, water) is stored on the herd but not published, so a persistently unsecured yard is invisible; a range-housed dog with no structure is permanently unprotectable and only the chore that failed shows',
    );
    await expect(office.getByText(/Secured: /)).toBeVisible();
    await expect(office.getByText(/Sheltered: /)).toBeVisible();
    await expect(office.getByText(/Watered: /)).toBeVisible();
  });

  test('An unfit or dead dog cannot be assigned.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: GD-03 and GD-06 - there is no assignment picker at all: assign_guardian lives only in the Manual manage_predation form, even that carries no fitness metadata, and dead guardian ids consume the assignment cap with no unlink tool',
    );
    const picker = office.getByRole('combobox', { name: /dog/i });
    await expect(picker).toBeVisible();
    await picker.click();
    await expect(
      office.getByRole('option', { name: /stale walk|unwell/i }).first(),
    ).toBeDisabled();
  });

  test('The dog has no saleable product and every sale attempt is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: GD-05 and Gate 8 (partial) - the no-sale claim is a static note on the guardian Protection tab, which the opening flock does not even offer; a working dog can still be sold through the generic live-head outlet and no sale attempt teaches it with a refusal receipt and a dispose path',
    );
    await expect(office.getByText(/no product outlet|retired, not sold/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /dispose/i })).toBeVisible();
  });

  test('Predation losses reach the protected herds and their sale value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: GD-07 and Gate 4 (pass to protected herds and disease/liability; neighbour spread documented as a gap) - predation risk is not projected per protected herd in the desk and the Protection panel is not in the sheep or opening tab set',
    );
    await expect(office.getByText(/predation/i).first()).toBeVisible();
    await expect(office.getByText(/sale value/i)).toBeVisible();
  });

  test('A bite liability posts once and survives reassignment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: GD-02 - bite liability is only a journal notice: the readout and the Night poster use different triggers, and no card shows the amount, the incident or that it persists through reassignment',
    );
    await expect(office.getByText(/liability/i).first()).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    await expect(office.getByText(/survives reassignment/i)).toBeVisible();
  });

  test("A replacement does not restore a dead dog's protection for free.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: no replacement flow exists, so the protection reset and its cost cannot be shown',
    );
    await expect(office.getByText(/replacement/i).first()).toBeVisible();
    await expect(office.getByText(/cost/i).first()).toBeVisible();
  });

  test('The walk receipt shows the freshness and the herd cover; a sale attempt is refused in plain words because there is no product outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await office.getByRole('button', { name: 'Run a species chore' }).first().click();
    const action = page.getByRole('dialog').last();
    await expect(action.getByLabel('Target')).toContainText('H-001');
    test.fail(
      true,
      'gap: the generic chore receipt carries no walk freshness and no cover per herd',
    );
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/freshness/i)).toBeVisible();
    await expect(action.getByText(/cover/i).first()).toBeVisible();
  });

  test('The assignment picker disables unfit or stale-walk dogs with the reason visible, and the preview shows cover before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no assign-guardian action exists in the Guided catalog, so there is no dog picker with fitness reasons and no cover-before/after preview',
    );
    const picker = office.getByRole('combobox', { name: /dog/i });
    await expect(picker).toBeVisible();
    await picker.click();
    await expect(
      office.getByRole('option', { name: /stale walk|unwell|cap reached/i }).first(),
    ).toBeDisabled();
    await expect(office.getByText(/cover before/i)).toBeVisible();
    await expect(office.getByText(/cover after/i)).toBeVisible();
  });

  test('Feed and water are bounded, unit-labelled and defaulted to the reserve gap.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    const meters = office.getByRole('region', { name: 'Reserve meters' });
    // The reserve meters are unit-labelled (kg, L) and show the zero gap.
    await expect(
      meters.getByRole('progressbar', { name: 'Feed days remaining' }),
    ).toHaveAttribute('aria-valuetext', /0 d/);
    await expect(meters.getByText(/kg on hand/)).toBeVisible();
    await expect(meters.getByText(/L on hand/)).toBeVisible();
    await office.getByRole('tab', { name: 'Feed' }).click();
    await office.getByRole('button', { name: 'Feed herd' }).click();
    const action = page.getByRole('dialog').last();
    test.fail(
      true,
      'gap: the feed form has no bounded kg or L inputs and no reserve-gap default - only the herd target is offered',
    );
    await expect(
      action.getByRole('spinbutton', { name: /feed/i }),
    ).toBeVisible();
    await expect(action.getByText(/reserve gap/i)).toBeVisible();
  });

  test('The dog page at 360 px has no horizontal overflow and 44 px action targets.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await noOverflow360(page, { dialog: true });
    // Engine authority: WORKING_DOG_CAP is 4, and an overrun gets its own code
    // so the agent can tell it from a structure's headroom.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const tooMany = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'guardian_dog', head: 5 } },
      ]);
      expect(tooMany.ok, 'buying past the working-dog cap is refused').toBe(false);
      expect(tooMany.code).toBe('WORKING_DOG_LIMIT_EXCEEDED');
    } finally {
      await stopSession(page.request, sessionId);
    }
    const short = await office.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    test.fail(
      true,
      'gap: action buttons are size="sm" at 28 px, below the 44 px walk/assign target',
    );
    expect(short, 'every visible action target is at least 44 px').toEqual([]);
  });

  test('Axe reports no serious/critical violations with the assignment and liability dialogs open.', async ({
    page,
  }) => {
    await startFarm(page);
    await herdPage(page);
    test.fail(
      true,
      'gap: the surface has serious axe violations (color-contrast) and there is no assign-guardian card and no liability card to open',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('button', { name: /assign guardian/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /liability/i }),
    ).toBeVisible();
  });
});
