const { Events } = require('discord.js');

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction, client) {
        if (!interaction.isChatInputCommand()) return;

        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        try {
            await command.execute(interaction, client);
        } catch (error) {
            console.error(`Error in /${interaction.commandName}:`, error);

            const payload = {
                content: '❌ An error occurred while executing this command.'
            };

            try {
                if (interaction.deferred || interaction.replied) {
                    await interaction.editReply(payload);
                } else {
                    await interaction.reply(payload);
                }
            } catch (replyError) {
                console.error('Could not send the error message:', replyError);
            }
        }
    }
};
