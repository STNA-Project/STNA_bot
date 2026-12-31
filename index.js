
require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');

const {
    Client,
    Collection,
    GatewayIntentBits,
    Events,
    ActivityType
} = require('discord.js');

// Environment variables
if (!process.env.TOKEN) {
    console.error('Missing TOKEN in .env.');
    process.exit(1);
}

// Discord client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildInvites,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildPresences,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildMessageTyping,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.DirectMessageReactions,
        GatewayIntentBits.DirectMessageTyping,
        GatewayIntentBits.GuildScheduledEvents,
        GatewayIntentBits.GuildWebhooks,
        GatewayIntentBits.GuildIntegrations,
        GatewayIntentBits.GuildBans,
        GatewayIntentBits.GuildEmojisAndStickers
    ]
});

client.commands = new Collection();

// Load commands
const commandsPath = path.join(__dirname, 'commands');

if (fs.existsSync(commandsPath)) {
    for (const file of fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'))) {
        try {
            const command = require(path.join(commandsPath, file));

            if (!command.data || typeof command.execute !== 'function') {
                console.warn(`Skipping invalid command file: ${file}`);
                continue;
            }

            client.commands.set(command.data.name, command);
            console.log(`Loaded command: ${command.data.name}`);
        } catch (error) {
            console.error(`Failed to load command ${file}:`, error);
        }
    }
}

// Load events
const eventsPath = path.join(__dirname, 'events');

if (fs.existsSync(eventsPath)) {
    for (const file of fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'))) {
        try {
            const event = require(path.join(eventsPath, file));

            if (!event.name || typeof event.execute !== 'function') {
                console.warn(`Skipping invalid event file: ${file}`);
                continue;
            }

            const method = event.once ? 'once' : 'on';

            client[method](event.name, (...args) => event.execute(...args, client));

            console.log(`Loaded event: ${event.name}`);
        } catch (error) {
            console.error(`Failed to load event ${file}:`, error);
        }
    }
}

// Bot ready
client.once(Events.ClientReady, async readyClient => {
    console.log(`${readyClient.user.tag} is online!`);

    // Twitch streaming status
    readyClient.user.setPresence({
        activities: [
            {
                name: `${readyClient.guilds.cache.reduce((total, guild) => total + guild.memberCount, 0)} members`,
                type: ActivityType.Streaming,
                url: `https://www.twitch.tv/${process.env.TWITCH_USERNAME ?? 'poluxcitytv'}`
            }
        ],
        status: 'online'
    });

    console.log('Twitch streaming status activated!');

    // Connection message
    try {
        const channel = await readyClient.channels.fetch('1580284990296432673');

        if (!channel || !channel.isTextBased() || !channel.send) {
            console.error('Connection channel not found or is not text-based.');
            return;
        }

        await channel.send("I'm connected as <@1586810319961985167> !");
        console.log('Connection message sent successfully.');
    } catch (error) {
        console.error('Unable to send connection message:', error);
    }
});

// Login
client.login(process.env.TOKEN).catch(error => {
    console.error('Unable to log in to Discord:', error);
    process.exit(1);
});
