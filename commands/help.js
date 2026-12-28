const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show the bot commands.'),
    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor(0x2563EB)
            .setTitle('STNA Bot — Help')
            .setDescription('Here are the commands currently available :')
            .addFields(
                {
                    name: 'General',
                    value: '`/ping` — Check whether the bot is online.\\n`/help` — Show this help message.',
                    inline: false
                },
                {
                    name: 'Project',
                    value: '`/progress` — Display the current project progress.',
                    inline: false
                },
                {
                    name: 'Ping',
                    value: '`/ping` - Display the current ping',
                    inline: false
                }
            )
            .setFooter({ text: 'STNA Project' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });

        console.log(`Help command executed by ${interaction.user.tag} (${interaction.user.id})`);
    }
};
