const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check the bot response time.'),
    async execute(interaction, client) {
        const sent = await interaction.reply({
            content: 'Pinging...',
            withResponse: true
        });
        const latency = sent.resource?.message?.createdTimestamp
            ? sent.resource.message.createdTimestamp - interaction.createdTimestamp
            : Date.now() - interaction.createdTimestamp;

        await interaction.editReply(`🏓 Pong! Approx. ${latency}ms`);

        console.log(`Ping command executed by ${interaction.user.tag} (${interaction.user.id})`);
    }
};
