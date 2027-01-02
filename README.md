# Glyph

A daily word games aggregator for the web, written in React.

## How it Works

Glyph accurately recreates popular daily word games using data from their APIs. It hosts these games in one place with a minimal interface and PocketBase backend.

> [!NOTE]  
> This repository does not include any official content (i.e. puzzles).

## Games

- The Mini
- The Midi
- The Daily
- Connections
- Wordle
- Strands
- Minute Cryptic
- Bracket City

## Features

- Solve daily and archived puzzles
- Compete with friends on a per-game leaderboard
- Track your statistics and completion
- Create and share custom puzzles

## Development

The following are required to develop and run this project:

- `pocketbase.bin` file in the root directory
  - Can be installed on most linux and macOS systems with `./scripts/pb_init.sh`
- bun

Setup and run:

```bash
cp .env.example .env
bun install
bun run dev
```

Check the logs for a PocketBase setup URL. Create an admin account, then go to settings > crons and run the `archive` job.
