# Back Row

Chat with friends, call them, and watch things together. Use Chrome or Edge on
a computer to share movies. Chatting and calling also work in a phone browser.

## Put it online

1. Upload everything in this folder to your GitHub repository, except
   `node_modules`. `package.json` must be at the top level.
2. Your host (Render, Railway or similar) builds with `npm install` and starts
   with `npm start`. It needs Node 22.13 or newer.
3. Set these environment variables on the host:

| Name | What it is |
|---|---|
| `DATABASE_URL` | Postgres connection string. **Without it, accounts and messages are erased whenever the host restarts.** |
| `TURN_URL`, `TURN_USER`, `TURN_PASS` | Your relay, so calls connect on every network |

To check, open your address with `/status.json` on the end. You want
`"relay":true` and `"storage":"postgres"`.

### Getting a free database (Neon)

1. Sign up at https://neon.com and create a project.
2. Press Connect and copy the connection string. It starts with `postgresql://`.
3. Paste it as `DATABASE_URL` on your host. Keep it private: it opens the
   whole database.

## Run it on your computer

    npm install
    npm start

Open http://localhost:3000. Data is kept in `backrow.db` in this folder.

## How signing in works

People choose a name and a username. Their browser remembers them. Each account
has one sign-in code, shown when it is created and in Settings, for using
another device. There is no way to recover an account if the code is lost.

## Limits

- Calls: up to 6 people. Groups: up to 30.
- The person sharing uploads one copy of the movie per viewer, at up to 8 Mbps
  each, so bigger groups need a fast upload.
- Messages are stored on your database and are not end-to-end encrypted.
- Netflix, Prime Video and similar usually show up black when shared. That is
  their copy protection.
