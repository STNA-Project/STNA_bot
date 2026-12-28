const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('clearinvites')
        .setDescription('Clears all invites from the server.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

    async execute(interaction) {
        if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
            return interaction.reply({
                content: 'You do not have permission to clear invites.',
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: false });

        try {
            const invites = await interaction.guild.invites.fetch();

            let deleted = 0;

            for (const invite of invites.values()) {
                try {
                    await invite.delete('Bulk invite cleanup');
                    deleted++;
                } catch (error) {
                    console.error(`Could not delete invite ${invite.code}:`, error);
                }
            }

            await interaction.editReply({
                content: `Successfully deleted ${deleted} invite(s).`
            });

        } catch (error) {
            console.error('Failed to clear invites:', error);

            await interaction.editReply({
                content: 'Failed to retrieve server invites. Check the bot permissions.'
            });
        }
    }
};