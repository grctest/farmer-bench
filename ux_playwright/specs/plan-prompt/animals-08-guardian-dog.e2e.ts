import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Guardian dog - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Working Dogs card in the Holdings area; a
 * Dog detail card; a predation-pressure banner on guarded herds; a "walk the
 * dogs" suggestion.
 *
 * Analysis (Partially supported): the dog is a real herd with a Protection tab
 * that publishes predation risk, avoided-risk percentage, recovery steps and a
 * no-sale note, and sale verbs are filtered from its herd board and selection
 * dock; but there is no dog card, no yard or walk surface, no guarded-herd
 * assignment in the guided UI, no measured loss ledger, and the no-sale guard
 * depends on a species string that defaults to sellable when unknown.
 *
 * Results (prompt_results/entity-readiness/animals/guardian-dog): partially
 * functional; findings 1 critical, 0 high, 1 medium, 7 low - the auction outlet
 * pays cash for a guardian dog (GD-04), `workingAnimal` is persisted but never
 * read (GD-05), and the predation seam itself is source-verified.
 */
const prompt = loadPrompt('plan-prompt/animals-08-guardian-dog.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Herd board')).toBeVisible();
  return office;
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await expect(office.getByText('Herd page').first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, walk and assign a dog without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The dog is only a herd today: the generic board and the guided care verb
    // are the whole surface, and the shop sells the species like livestock.
    await expect(
      office.getByRole('group', { name: /^Herd H-/ }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Guided care' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no Working Dogs card, dog detail, walk action on a dog card or guarded-herd picker exists in the Guided catalog - assign_guardian lives only in the Manual manage_predation form and the Protection tab has no button',
    );
    await expect(
      office.getByRole('region', { name: 'Working dogs' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Walk (the )?dogs/ }),
    ).toBeVisible();
  });

  test('Buying a dog and retiring one show a preview and confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await shop.getByRole('button', { name: /^animals$/i }).click();
    // The species is buyable through the generic livestock purchase...
    await expect(
      shop.getByRole('button', { name: 'Buy Guardian dog' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: buying is the generic livestock purchase with no count-of-4, yard or avoided-loss preview, and there is no retire flow with a disposal cost and no payout - the only statement is a sellNote string on the herd module',
    );
    await expect(shop.getByText(/1 to 4 dogs|count/i)).toBeVisible();
    await expect(shop.getByText(/avoided loss/i)).toBeVisible();
  });

  test('Walk and loss results appear in the journal and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no journal line names the dog or the walk - the chore result is a generic species-chore outcome - and there is no weekly loss ledger to inspect',
    );
    await expect(turns.getByText(/walked|predation/i)).toBeVisible();
  });

  test('No UI path offers to sell a guardian dog or lists it as a product.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The no-sale statement exists, but only inside the guardian Protection
    // tab, which the opening poultry flock does not offer.
    await expect(
      office.getByRole('tab', { name: 'Protection' }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: GD-04 (Critical) - the auction outlet pays cash for a guardian dog at book value (`auctionBookValueCentsPerHead` falls back to `herd.valueCents/head`, 40,000 c basis times welfare less commission, yardage, 2.5 % shrink and transport) instead of refusing with NO_SALE_OUTLET; the no-sale note also lives only in the guardian Protection tab and the module sellNote, and speciesSellable returns true for an unknown species',
    );
    await expect(
      office.getByText(/Guardian dogs have no sale value/),
    ).toBeVisible();
    // Engine authority (GD-04 positive regression): auctioning a dog is
    // refused with NO_SALE_OUTLET and neither cash nor head moves.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await turnContext(page.request, sessionId);
      const idsBefore = new Set(
        (before.records ?? [])
          .filter((record) => record.kind === 'herd')
          .map((record) => record.id),
      );
      const bought = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'guardian_dog', head: 1 } },
      ]);
      expect(
        bought.ok,
        `the dog purchase should succeed: ${bought.code}`,
      ).toBe(true);
      const afterBuy = await turnContext(page.request, sessionId);
      const dogId = (afterBuy.records ?? []).find(
        (record) => record.kind === 'herd' && !idsBefore.has(record.id),
      )?.id;
      expect(dogId, 'the bought dog is a herd record').toBeDefined();
      const cashBefore =
        (await sessionDetail(page.request, sessionId)).context?.finance
          ?.cashCents ?? 0;
      const auction = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_livestock',
          args: { herdId: dogId, action: 'auction', headCount: 1 },
        },
      ]);
      expect(auction.ok, 'a guardian dog has no sale outlet').toBe(false);
      expect(auction.code, 'the refusal names the missing sale outlet').toBe(
        'NO_SALE_OUTLET',
      );
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'no cash is paid for a guardian dog',
      ).toBe(cashBefore);
      expect(
        (after.context?.records ?? []).some((record) => record.id === dogId),
        'the dog stays on the farm',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The predation panel shows measured losses with dogs versus a baseline, labelled as estimate or settled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    // The nearest published surface is the flat herd-alert block.
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Protection panel shows a risk band, a "% avoided" share, days to peak and recovery steps, but the engine loss comparison (protection before/with dogs) and the event history are never projected - there is no baseline-versus-measured ledger, no weekly summary and no chart',
    );
    await expect(
      office.getByRole('region', { name: /predation panel/i }),
    ).toBeVisible();
    await expect(office.getByText(/baseline/i)).toBeVisible();
  });

  test('An unwalked, sick or dead dog visibly weakens protection.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // Walk efficacy exists in the engine but is not projected into the herd
    // view, so nothing on screen can distinguish a stale walk.
    await expect(
      office.getByRole('region', { name: 'Condition gauge' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no protection chip (active / weakened / inactive) and no weakest-factor line; the engine computes `guardianWalkReduction` (0.55 ceiling, 30-day freshness, health floor `((health - 40)/30)` zero below 40, head factor zero when dead, zero when the yard is unsecured or unsheltered) but the herd view maps only risk band, avoided %, recovery steps, days to peak and event count',
    );
    await expect(office.getByText(/Protection: weakened/)).toBeVisible();
    await expect(office.getByText(/not walked today/i)).toBeVisible();
  });

  test('The 4-dog limit is enforced with a clear message.', async ({ page }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    await shop.getByRole('button', { name: /^animals$/i }).click();
    await expect(
      shop.getByRole('button', { name: 'Buy Guardian dog' }),
    ).toBeVisible();
    // Engine authority (verification: the 4-head cap refuses the fifth dog):
    // the fourth dog fits and the fifth is refused with its own code, without
    // moving cash.
    const { sessionId } = await createSession(page.request);
    try {
      let refusal: TurnResultView | undefined;
      let cashBeforeRefusal = 0;
      for (let attempt = 0; attempt < 5 && refusal === undefined; attempt += 1) {
        const before = await sessionDetail(page.request, sessionId);
        cashBeforeRefusal = before.context?.finance?.cashCents ?? 0;
        const bought = await submitTurn(page.request, sessionId, [
          { name: 'buy_livestock', args: { species: 'guardian_dog', head: 1 } },
        ]);
        if (!bought.ok) refusal = bought;
      }
      expect(
        refusal?.code,
        'the dog past the working limit is refused specifically',
      ).toBe('WORKING_DOG_LIMIT_EXCEEDED');
      expect(
        refusal?.results[0]?.details?.['cap'],
        'the working-dog cap is 4',
      ).toBe(4);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused fifth dog moves no cash',
      ).toBe(cashBeforeRefusal);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the working-dog cap of 4 is enforced only as the engine refusal WORKING_DOG_LIMIT_EXCEEDED - the shop card and purchase form show no "N of 4" count and no plain message that a fifth dog will not fit',
    );
    await expect(shop.getByText(/2 of 4|of 4 dogs/i)).toBeVisible();
  });

  test('Yard exposure in heat/cold is surfaced with an action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: GD-07 (Low) - there is no dog yard card and no sheltered/secured/water state; `yardSiting {secured, sheltered, water}` is persisted and `repair_yard` (12,000 c) / `water_yard` (400 c) rewrite it, but heat and cold danger is a generic herd alert with no dog-specific `dog:thermal:<herd>` alert and no "Add shelter" action tied to the dog',
    );
    await expect(office.getByRole('region', { name: 'Yard card' })).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Add shelter/i }),
    ).toBeVisible();
  });

  test("The dog's cost is presented as carried by protected enterprises, not as a revenue asset.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('group', { name: /^Herd H-/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no dog cost is presented at all - no per-dog price with feed and chore cost against an avoided-loss range, and no protected-enterprise framing',
    );
    await expect(
      office.getByText(/carried by protected enterprises/i),
    ).toBeVisible();
  });

  test('No player surface shows a price, buyer or Sell control for the dog; the identity line is present in the card and detail.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The herd page never offers a sale note for the opening flock, and the
    // guardian note is unreachable without a dog herd.
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: the working-animal note sits only inside the Protection tab of a guardian herd, and the herd card, shop entry and selected-entity card carry neither it nor a dog card/detail that could',
    );
    await expect(
      office.getByText('Working animal - no saleable products.'),
    ).toBeVisible();
  });

  test('The avoided-loss figure is labelled an estimate and is never added to cash or NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('group', { name: /^Herd H-/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the only figure is a bare "% avoided" share with no estimate label and no baseline; no avoided-loss money figure is shown, so it is neither labelled nor provably kept out of cash and NAV',
    );
    await expect(office.getByText(/avoided loss/i)).toBeVisible();
    await expect(office.getByText(/estimate/i)).toBeVisible();
  });

  test('Buying, walking and retiring end on an in-dialog receipt and post to the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('group', { name: /^Herd H-/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no dog purchase, walk or retire action exists with a named-dog receipt (wage posted, protection before -> after), and nothing posts a dog line to the journal',
    );
    await expect(
      office.getByText(/Dog joined the yard|wage posted/i),
    ).toBeVisible();
  });

  test('Protection status is text plus icon and names what weakened it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('group', { name: /^Herd H-/ }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: ProtectionPanel has no active/weakened/inactive chip and no weakest-factor sentence - it shows a risk band, a "% avoided" number and days to peak',
    );
    await expect(
      office.getByText(/Protection: (active|weakened|inactive)/),
    ).toBeVisible();
  });

  test('A test would fail if a Sell path for the dog appeared or if an unwalked dog still read "active".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no dog record or protection chip on the opening farm, so the invariant cannot be exercised - no Sell control for a dog is rendered and no unwalked dog reads "active"',
    );
    await expect(
      office.getByRole('region', { name: 'Working dogs' }),
    ).toBeVisible();
    await expect(office.getByText(/Protection: active/)).toHaveCount(0);
  });

});
