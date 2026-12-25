# Football Community Discord Bot

A Discord bot with searchable football-team selection and configurable chat moderation. `/team` asks which club you support and offers matching clubs as you type. Moderation gives three warnings (the third says it is the last warning), then applies a 24-hour Discord timeout on the next violation. Warning counts are saved in `data/warnings.json` and reset after a successful timeout.

## Set up the Discord application

1. Create an application and bot in the [Discord Developer Portal](https://discord.com/developers/applications).
2. Copy the bot token and application ID into `.env` (start from `.env.example`). Optionally set `GUILD_ID` to register commands in a single test server.
3. Under **Bot → Privileged Gateway Intents**, enable **Message Content Intent**.
4. Invite the bot with the `bot` and `applications.commands` scopes. Grant it **View Channels**, **Send Messages**, and **Moderate Members** permissions. Keep the bot's role above members it may time out.
5. Set `BAD_WORDS` to a comma-separated list of words or phrases your server wants moderated. Matching ignores case and punctuation boundaries. Keep the list appropriate for your community.

## Run locally

Requires Node.js 22 or later.

```sh
npm install
cp .env.example .env
# Edit .env with your bot token, application ID, and moderation terms.
npm start
```

Run the focused tests with `npm test`.

## Keep it online

The bot needs a persistent, always-on host; it cannot be kept online by running it on a personal computer that shuts down. For an Ubuntu VPS, install Docker Engine and the Docker Compose plugin, then enable Docker at boot:

```sh
sudo systemctl enable --now docker
```

The included GitHub Actions workflow deploys the bot whenever changes reach `main`. Before merging or running it, add these under the repository's **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
| --- | --- |
| `VPS_HOST` | VPS IP address or hostname |
| `VPS_USER` | SSH user with permission to run Docker Compose |
| `VPS_SSH_PRIVATE_KEY` | Private key whose public key is in that user's `authorized_keys` |
| `VPS_SSH_KNOWN_HOSTS` | Verified SSH host-key line for the VPS |
| `DISCORD_TOKEN` | Discord bot token |
| `CLIENT_ID` | Discord application ID |
| `BAD_WORDS` | Comma-separated words or phrases to moderate |
| `VPS_SSH_PORT` | Optional; defaults to `22` |
| `GUILD_ID` | Optional; a test server ID for faster command registration |

Generate a dedicated SSH key for deployment and add only its **public** key to the VPS user's `~/.ssh/authorized_keys`; store the private key only as the GitHub secret. Get the known-hosts line with `ssh-keyscan -H -p <port> <host>` and verify its fingerprint with your VPS provider before saving it as `VPS_SSH_KNOWN_HOSTS`.

The workflow clones or updates this public repository on the VPS, writes the bot configuration to a private `.env` file, and runs `docker compose up -d --build`. Compose restarts the bot after a crash or host reboot and stores warning counts in the mounted `data/` directory. Do not commit `.env` or share the bot token.
