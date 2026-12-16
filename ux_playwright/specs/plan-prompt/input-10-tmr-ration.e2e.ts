import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * TMR ration - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Feed` card on the herd group; a `Ration
 * incomplete` chip; a `Mix TMR` action in the feed barn; a milk or gain
 * response card after feeding.
 *
 * Analysis (Partially supported): the herd card already publishes a real
 * ration readout (completeness, named missing components, the 7-day switch
 * clock, feed cover, mixer calibration) and the engine prices incomplete
 * rations, but TMR mixing has no guided action or component builder, the
 * expected-versus-actual response card does not exist, and the switch penalty
 * is shown only after the ration has already changed.
 *
 * Results (prompt_results/entity-readiness/input/tmr-ration): partially ready;
 * overall Partially functional, economics Not evidenced; findings 0 critical,
 * 1 high (TMR-01), 5 medium (TMR-02, TMR-03, TMR-04, TMR-05, TMR-06),
 * 1 low (TMR-07).
 */
const prompt = loadPrompt('plan-prompt/input-10-tmr-ration.md');

/** Open the first herd's Feed tab, where the ration card lives. */
async function feedTab(page: import('@playwright/test').Page) {
  await startFarm(page);
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Herd board', { exact: true }).first()).toBeVisible();
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await office.getByRole('tab', { name: 'Feed' }).click();
  await expect(office.getByRole('region', { name: 'Ration' }).first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain what makes a ration complete and fix one that is not.', async ({
    page,
  }) => {
    const office = await feedTab(page);
    // The card is honest about having no ration yet...
    await expect(office.getByText(/No ration recorded yet/)).toBeVisible();
    test.fail(
      true,
      'gap: TMR-02 - the ration card reads a persisted ration but cannot build one - with no ration recorded there is no completeness breakdown and no component rows to fix; a bare tmr-ration label fed with all four components still scores 0.75',
    );
    await expect(office.getByText(/completeness/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Missing components are named before feeding, not discovered after.', async ({
    page,
  }) => {
    const office = await feedTab(page);
    await expect(
      office.getByRole('button', { name: 'Feed herd' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: TMR-02 - no missing-component list is shown before a feed - the card only prints `Missing: ...` once a persisted incomplete ration exists, and the dairy early return ignores fed components beside a bare TMR label',
    );
    await expect(office.getByText(/missing component/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Expected and actual performance are shown together with a plain explanation of gaps.', async ({
    page,
  }) => {
    const office = await feedTab(page);
    await expect(office.getByText('Ration', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: TMR-06 - no expected-versus-actual performance card exists - the observation publishes the output multiplier and feed days, not expected milk/gain against the night\'s actual; milk fat/protein stay volume-only so the ration never moves settlement components',
    );
    await expect(office.getByText(/expected.*actual|actual.*expected/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A ration switch shows the transition penalty and its dates before it is confirmed.', async ({
    page,
  }) => {
    const office = await feedTab(page);
    test.fail(
      true,
      'gap: TMR-01 - the switch clock banner appears only after the ration changed - no pre-confirm banner with dates and a postpone option exists, and a caller-declared transitionDays >= 7 suppresses the acidosis hazard and the switch penalty with no persisted transition evidence',
    );
    await expect(office.getByText(/transition penalty/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Feed lots are consumed once and cost posts once.', async ({ page }) => {
    const office = await feedTab(page);
    await expect(office.getByText('Ration', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: TMR-05 - no feeding receipt reconciles one lot consumption to one cost posting; the 7-day dairy top-dress is stamped by mix_tmr without any feeding and by feed regardless of completeness',
    );
    await expect(office.getByText(/posted once/)).toBeVisible({ timeout: 2_000 });
  });

  test('Rejections leave the ration and the lot intact.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'mix_tmr', args: {} },
      ]);
      expect(result.ok, 'a TMR mix without a herd is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the refused mix posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or lot id appears on the feed surface; rations, components and lots are chosen by name with quantity and cost.', async ({
    page,
  }) => {
    const office = await feedTab(page);
    test.fail(
      true,
      'gap: TMR-03 - no ration builder with named components and lots exists - the expert mix_tmr form asks for raw lot ids and kg, and the ration header prints its raw id; bought and mixed TMR share one identity with a bypassable null supplier',
    );
    await expect(
      office.getByRole('combobox', { name: /Component/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("Component amounts are bounded, unit-labelled and defaulted from the species' requirement, and expected performance is labelled an estimate.", async ({
    page,
  }) => {
    const office = await feedTab(page);
    test.fail(
      true,
      'gap: no component amount control exists, so bounds, units, species defaults and an estimate label are absent',
    );
    await expect(
      office.getByRole('spinbutton', { name: /kg/i }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The preview shows completeness, cost per head, expected response and switch-penalty dates together, and feeding ends in a receipt.', async ({
    page,
  }) => {
    const office = await feedTab(page);
    test.fail(
      true,
      'gap: TMR-04/TMR-07 - no TMR preview exists, so completeness, cost per head, expected response and switch-penalty dates are never shown together - the feed receipt is generic; a mixed TMR is charged 25% sorting waste as if it were pure grain, and the economics are not evidenced',
    );
    await expect(office.getByText(/cost per head/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A component with no stock shows `none in storage` plus its price, never a zero amount; a test names that behaviour.', async ({
    page,
  }) => {
    const office = await feedTab(page);
    test.fail(
      true,
      'gap: no component stock list exists, so an empty component cannot read `none in storage` with its price',
    );
    await expect(office.getByText(/none in storage/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the builder has no horizontal overflow and axe is clean with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: no TMR builder dialog exists; only the Animals desk shell can be measured',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Ration builder' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
