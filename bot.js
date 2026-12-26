import mineflayer from 'mineflayer'

const bot = mineflayer.createBot({
  host: '127.0.0.1',
  port: 25565,
  username: 'PvPBot',
  auth: 'offline',
  version: '1.21.11'
})

bot.once('spawn', () => console.log('spawned at', bot.entity.position))
bot.on('kicked', reason => console.log('kicked:', reason))
bot.on('error', err => console.log('error:', err.message))
bot.on('end', reason => console.log('disconnected:', reason))
