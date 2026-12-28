const { SlashCommandBuilder, AttachmentBuilder } = require('discord.js');
const { createCanvas } = require('@napi-rs/canvas');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('progress')
        .setDescription('Display the current STNA project progress.'),
    async execute(interaction) {
        // Acknowledge immediately so image rendering cannot cause an Unknown interaction error.
        await interaction.deferReply();

        const rawProgress = process.env.PROJECT_PROGRESS ?? '0';
        const progress = Number(rawProgress);

        if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
            await interaction.editReply(
                'This is the progression of the Discord bot.'
            );
            return;
        }

        const canvas = createCanvas(1000, 420);
        const ctx = canvas.getContext('2d');

        // Background
        const background = ctx.createLinearGradient(0, 0, 1000, 420);
        background.addColorStop(0, '#071426');
        background.addColorStop(1, '#102B4C');
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, 1000, 420);

        // Subtle decorative circles
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = '#60A5FA';
        ctx.beginPath();
        ctx.arc(900, 45, 180, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(80, 400, 130, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 48px Arial';
        ctx.fillText('STNA PROJECT', 64, 92);

        ctx.fillStyle = '#A9BED6';
        ctx.font = '24px Arial';
        ctx.fillText('PROJECT PROGRESS', 66, 145);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 100px Arial';
        ctx.fillText(`${Math.round(progress)}%`, 64, 275);

        const status = progress >= 100
            ? 'PROJECT COMPLETED'
            : progress >= 75
                ? 'FINAL STRETCH'
                : progress >= 40
                    ? 'GOOD PROGRESS'
                    : progress > 0
                        ? 'IN PROGRESS'
                        : 'NOT STARTED';

        ctx.fillStyle = '#A9BED6';
        ctx.font = 'bold 22px Arial';
        ctx.fillText(status, 68, 325);

        // Progress track
        const x = 500;
        const y = 205;
        const width = 430;
        const height = 34;
        const radius = 17;

        ctx.fillStyle = '#233D5B';
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, radius);
        ctx.fill();

        if (progress > 0) {
            const fillWidth = Math.max(height, width * progress / 100);
            const hue = progress * 1.2;
            const fill = ctx.createLinearGradient(x, y, x + width, y);
            fill.addColorStop(0, `hsl(${hue}, 85%, 58%)`);
            fill.addColorStop(1, '#60A5FA');
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.roundRect(x, y, Math.min(fillWidth, width), height, radius);
            ctx.fill();
        }

        ctx.fillStyle = '#D5E4F5';
        ctx.font = '20px Arial';
        ctx.fillText('STNA DEVELOPMENT', 500, 175);
        ctx.fillStyle = '#8FA9C5';
        ctx.font = '18px Arial';
        ctx.fillText('0%', 500, 280);
        ctx.textAlign = 'right';
        ctx.fillText('100%', 930, 280);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#8FA9C5';
        ctx.font = '17px Arial';
        ctx.fillText('This is the progression of the Discord bot', 500, 340);

        const png = await canvas.encode('png');
        const fileName = `stna_progress_${Date.now()}_${Math.round(progress)}.png`;
        const attachment = new AttachmentBuilder(png, { name: fileName });

        await interaction.editReply({ files: [attachment] });
        await interaction.editReply({ content: `### Today's, at ${new Date().toLocaleString()} : Current project progress is at ${progress}%` });

        console.log(`Progress command executed by ${interaction.user.tag} (${interaction.user.id})`);
    }
};
