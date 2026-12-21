import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";
import { chatScreen } from "./support/chat.ts";
import { openPairedChat, pairWithGateway } from "./support/launch.ts";
import { conversation, submittedMessages } from "./support/messages.ts";

test.describe("Chat after an app restart", () => {
  test.beforeEach(pairWithGateway);

  test.afterEach(async ({ device }) => {
    await device.closeApp();
  });

  test("Send a follow-up without pairing again", async ({ device, platform, screen }) => {
    const phone = { device, platform, screen };
    const chat = chatScreen(phone);
    const { firstMessage, secondMessage, followUpMessage } = conversation();

    const firstTurn = await chat.sendAndRead(firstMessage);
    const secondTurn = await chat.sendAndRead(secondMessage);

    await device.closeApp();
    await openPairedChat(phone);
    const restoredReplies = await chat.readReplies(secondMessage);
    const draftAfterRestart = await chat.composer.inputValue();
    const pairingPrompts = await chat.pairingPrompt.count();

    await chat.draft(followUpMessage);
    const draftBeforeSend = await chat.composer.inputValue();
    const sentBeforeTap = await submittedMessages();
    await chat.send.tap();
    const followUpReplies = await chat.readReplies(followUpMessage);

    await expect.poll(submittedMessages).toEqual({
      readable: true,
      malformed: 0,
      prompts: [firstMessage.prompt, secondMessage.prompt, followUpMessage.prompt],
    });
    expect(firstTurn).toEqual({
      sent: [firstMessage.prompt],
      replies: [firstMessage.reply],
      draft: "",
    });
    expect(secondTurn).toEqual({
      sent: [secondMessage.prompt],
      replies: [secondMessage.reply],
      draft: "",
    });
    expect(restoredReplies).toEqual([secondMessage.reply]);
    expect(pairingPrompts).toBe(0);
    expect(draftAfterRestart).toBe("");
    expect(draftBeforeSend).toBe(followUpMessage.prompt);
    expect(sentBeforeTap).toEqual({
      readable: true,
      malformed: 0,
      prompts: [firstMessage.prompt, secondMessage.prompt],
    });
    await expect(chat.composer).toHaveValue("");
    await expect(chat.message(followUpMessage)).toBeVisible();
    expect(followUpReplies).toEqual([followUpMessage.reply]);
  });
});
