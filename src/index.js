const fs = require("node:fs");
const path = require("node:path");
const {
  Client,
  GatewayIntentBits,
  PermissionFlagsBits,
  REST,
  Routes,
  SlashCommandBuilder,
} = require("discord.js");
const {
  containsBlockedTerm,
  getModerationAction,
  TIMEOUT_MS,
  WARNING_LIMIT,
} = require("./moderation");
const { searchTeams } = require("./teams");

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;
const blockedTerms = (process.env.BAD_WORDS ?? "")
  .split(",")
  .map((term) => term.trim())
  .filter(Boolean);

if (!token || !clientId) {
  throw new Error("Set DISCORD_TOKEN and CLIENT_ID in your environment or .env file.");
}
if (blockedTerms.length === 0) {
  console.warn("BAD_WORDS is empty; message moderation is disabled until terms are configured.");
}

const dataDirectory = path.join(__dirname, "..", "data");
const warningsPath = path.join(dataDirectory, "warnings.json");
fs.mkdirSync(dataDirectory, { recursive: true });

function loadWarnings() {
  if (!fs.existsSync(warningsPath)) return {};
  return JSON.parse(fs.readFileSync(warningsPath, "utf8"));
}

let warnings = loadWarnings();

function saveWarnings() {
  const temporaryPath = `${warningsPath}.tmp`;
  fs.writeFileSync(temporaryPath, JSON.stringify(warnings, null, 2));
  fs.renameSync(temporaryPath, warningsPath);
}

const teamCommand = new SlashCommandBuilder()
  .setName("team")
  .setDescription("Tell everyone which football team you support.")
  .addStringOption((option) =>
    option
      .setName("club")
      .setDescription("Search for your football team")
      .setRequired(true)
      .setAutocomplete(true),
  );

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once("ready", async (readyClient) => {
  const rest = new REST({ version: "10" }).setToken(token);
  const route = guildId
    ? Routes.applicationGuildCommands(clientId, guildId)
    : Routes.applicationCommands(clientId);

  await rest.put(route, { body: [teamCommand.toJSON()] });
  console.log(`Logged in as ${readyClient.user.tag}; team command registered.`);
});

client.on("interactionCreate", async (interaction) => {
  try {
    if (interaction.isAutocomplete()) {
      if (interaction.commandName !== "team") return;
      const query = interaction.options.getFocused();
      await interaction.respond(
        searchTeams(query).map((name) => ({ name, value: name })),
      );
      return;
    }

    if (interaction.isChatInputCommand() && interaction.commandName === "team") {
      const club = interaction.options.getString("club", true);
      await interaction.reply({
        content: `You support **${club}**! Who else supports them?`,
        allowedMentions: { parse: [] },
      });
    }
  } catch (error) {
    console.error("Could not handle Discord interaction:", error);
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: "Sorry, that did not work. Please try again.",
        ephemeral: true,
      }).catch((replyError) => console.error("Could not report interaction error:", replyError));
    }
  }
});

client.on("messageCreate", async (message) => {
  if (
    !message.guild ||
    message.author.bot ||
    blockedTerms.length === 0 ||
    !containsBlockedTerm(message.content, blockedTerms)
  ) {
    return;
  }

  const member = message.member;
  if (
    !member ||
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    member.permissions.has(PermissionFlagsBits.ModerateMembers)
  ) {
    return;
  }

  const warningKey = `${message.guild.id}:${message.author.id}`;
  const warningCount = warnings[warningKey] ?? 0;
  const action = getModerationAction(warningCount);

  if (action.type === "warning") {
    warnings[warningKey] = action.warningCount;
    saveWarnings();

    const notice =
      action.isLastWarning
        ? `This is your **last warning** (${action.warningCount}/${WARNING_LIMIT}). One more violation will result in a 24-hour timeout.`
        : `Please keep the chat respectful. This is warning **${action.warningCount}/${WARNING_LIMIT}**.`;
    await message.reply({
      content: `<@${message.author.id}> ${notice}`,
      allowedMentions: { users: [message.author.id] },
    }).catch((error) => console.error("Could not send moderation warning:", error));
    return;
  }

  if (!message.guild.members.me?.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    console.error(`Cannot timeout ${message.author.tag}: bot needs the Moderate Members permission.`);
    await message.reply("I cannot apply the timeout because I need the **Moderate Members** permission.")
      .catch((error) => console.error("Could not report missing timeout permission:", error));
    return;
  }

  try {
    await member.timeout(TIMEOUT_MS, "Repeated use of a configured blocked term");
    delete warnings[warningKey];
    saveWarnings();
    await message.reply({
      content: `<@${message.author.id}> has been timed out for 24 hours after repeated violations.`,
      allowedMentions: { users: [message.author.id] },
    }).catch((error) => console.error("Timeout applied, but notice could not be sent:", error));
  } catch (error) {
    console.error(`Could not timeout ${message.author.tag}:`, error);
    await message.reply("I could not apply the timeout. Please check my role position and Moderate Members permission.")
      .catch((replyError) => console.error("Could not report timeout failure:", replyError));
  }
});

client.login(token).catch((error) => {
  console.error("Could not connect to Discord:", error);
  process.exitCode = 1;
});
