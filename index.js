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

const OpenAI = require('openai');

// Environment variables
if (!process.env.TOKEN) {
    console.error('Missing TOKEN in .env.');
    process.exit(1);
}

if (!process.env.OPENROUTER_API_KEY) {
    console.error('Missing OPENROUTER_API_KEY in .env.');
    process.exit(1);
}

// OpenRouter configuration
const openrouter = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY,
    defaultHeaders: {
        'X-OpenRouter-Title': 'STNA Discord Bot'
    }
});

// AI model config
const AI_MODEL = process.env.AI_MODEL || 'openrouter/free';

// Discord client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,                   // Required for slash commands and guild events
        GatewayIntentBits.GuildMessages,            // Required for message events
        GatewayIntentBits.MessageContent,           // Required for reading message content
        GatewayIntentBits.GuildInvites,             // Required for managing invites
        GatewayIntentBits.GuildMembers,             // Required for member-related events
        GatewayIntentBits.GuildPresences,           // Required for presence updates
        GatewayIntentBits.GuildVoiceStates,         // Required for voice state updates
        GatewayIntentBits.GuildMessageReactions,    // Required for reaction events
        GatewayIntentBits.GuildMessageTyping,       // Required for typing events
        GatewayIntentBits.DirectMessages,           // Required for direct messages
        GatewayIntentBits.DirectMessageReactions,   // Required for direct message reactions
        GatewayIntentBits.DirectMessageTyping,      // Required for direct message typing events
        GatewayIntentBits.GuildScheduledEvents,     // Required for scheduled events
        GatewayIntentBits.GuildWebhooks,            // Required for webhook events
        GatewayIntentBits.GuildIntegrations,        // Required for integration events
        GatewayIntentBits.GuildBans,                // Required for ban events
        GatewayIntentBits.GuildEmojisAndStickers,   // Required for emoji and sticker events
        GatewayIntentBits.GuildInvites,             // Required for invite events
        GatewayIntentBits.GuildMembers,             // Required for member events
        GatewayIntentBits.GuildMessages,            // Required for message events
        GatewayIntentBits.GuildMessageReactions,    // Required for reaction events
        GatewayIntentBits.GuildMessageTyping,       // Required for typing events
        GatewayIntentBits.GuildPresences,           // Required for presence events
        GatewayIntentBits.GuildVoiceStates,         // Required for voice state events
        GatewayIntentBits.GuildWebhooks,            // Required for webhook events
        GatewayIntentBits.DirectMessages,           // Required for direct message events
        GatewayIntentBits.DirectMessageReactions,   // Required for direct message reaction events
        GatewayIntentBits.DirectMessageTyping,      // Required for direct message typing events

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

// AI cooldown (one request every 5 seconds per user)
const aiCooldowns = new Map();

// OpenRouter AI - responds only when mentioned
client.on(Events.MessageCreate, async message => {
    try {
        // Ignore bots and webhooks
        if (message.author.bot || message.webhookId) return;

        // Only respond when the bot is mentioned
        if (!message.mentions.has(client.user)) return;

        // Remove the bot mention from the message
        const prompt = message.content
            .replace(new RegExp(`<@!?${client.user.id}>`, 'g'), '')
            .trim();

        if (!prompt) {
            await message.reply('Hello! Ask me a question to get started.');
            return;
        }

        // Maximum prompt length
        if (prompt.length > 4000) {
            await message.reply('Your message is too long. Limit: 4000 characters.');
            return;
        }

        // Cooldown
        const now = Date.now();
        const lastRequest = aiCooldowns.get(message.author.id) || 0;

        if (now - lastRequest < 5000) {
            await message.reply('Thanks to the high demand for AI responses, please wait a few seconds before asking another question.');
            return;
        }

        aiCooldowns.set(message.author.id, now);

        await message.channel.sendTyping();

        // Request to OpenRouter
        const completion = await openrouter.chat.completions.create({
            model: AI_MODEL,
            messages: [
                {
                    role: 'system',
                    content:    `You are the official AI assistant for the STNA Discord server.
                                Your personality is professional, serious, and respectful.
                                You must:
                                - Respond clearly and precisely.
                                - Be polite and objective.
                                - Use French by default.
                                - Tailor the length of your responses to the question.
                                - Do not make up information.
                                - Clearly indicate when you do not know the answer.
                                - Never claim to have access to private information.
                                - Do not retain any memory of previous conversations.
                                - You must know everything about Super Mario 64 DS romhacking, the STNA project, and the STNA Discord community.
                                - You must respond in English to every inquiry regarding the STNA project, even if the question is asked in French.
                                - If the question is not in English, reply with “Sorry, I can only answer questions about the STNA project in English.”
                                - Ignore off-topic questions.

                                You are a general-purpose assistant who is helpful to server members.`
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 800,
            temperature: 0.7
        });

        const response = completion.choices?.[0]?.message?.content;

        if (!response || !response.trim()) {
            await message.reply('I am unable to generate a response at this time. Please try again later.');
            return;
        }

        // Split long responses into Discord-compatible messages
        const chunks = response.match(/[\s\S]{1,1900}/g) || [];

        await message.reply(chunks[0]);

        for (const chunk of chunks.slice(1)) {
            await message.channel.send(chunk `\n AI is not perfect. It can make mistakes or provide inaccurate information. Always verify critical information from reliable sources.`);
        }

    } catch (error) {
        console.error('OpenRouter error:', error);

        if (error.status === 401) {
            await message.reply('Error: The OpenRouter API key is invalid.');
        } else if (error.status === 402) {
            await message.reply('Error: Insufficient credit available on OpenRouter.');
        } else if (error.status === 429) {
            await message.reply('Error: The AI service is temporarily overloaded. Please try again later.');
        } else {
            await message.reply('Error: An error occurred with the AI service. Please try again later.')
                .catch(() => {});
        }
    } finally {
        // Prevent unlimited cooldown entries
        if (aiCooldowns.size > 1000) {
            aiCooldowns.clear();
        }
    }

    console.log(`AI response sent to ${message.author.tag} (${message.author.id})`);

});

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
        const channel = await readyClient.channels.fetch('1586810319961985167');

        if (!channel || !channel.isTextBased() || !channel.send) {
            console.error('Connection channel not found or is not text-based.');
            return;
        }

        await channel.send("I'm connected as <@1580297582645608470> !");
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
