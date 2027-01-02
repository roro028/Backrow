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

## During a call

- **React:** tap the smiley, or press 1 to 0 on the keyboard. The pop-out
  window has reactions too.
- **Sharing a movie:** press Share screen and choose "A movie or show", then pick
  the browser window it plays in and turn on the sound. Chrome keeps a shared
  *tab* from going properly full screen; a shared window has no such limit. If
  you do share just the tab, press the player's full screen button and then F11
  (Control, Command and F on a Mac).
- **Draw:** appears while someone shares a tab or window. Everyone watching in
  Back Row sees the drawings; they are not drawn on the real screen.
- **Movement:** all of it is in `public/motion.js` and uses GSAP, which is kept
  in `public/gsap.min.js` (free to use, see https://gsap.com/standard-license).
  Turn it down under Themes, Movement. It also stays off for anyone whose
  device asks for less motion.
- **Games:** ten of them, one at a time per call. Add your own questions and
  puzzles in `games/content.js`.
- **Deep Dive:** name one answer in 25 seconds; rarer answers sink you deeper.
  Questions and their answers, from obvious to rare, are in `games/dive.js`.
- **Landlords:** the full buy, rent and build board game for two to six people,
  with no limit or 60 or 90 minutes. Change street names, prices and cards at
  the top of `public/estate.js`. If someone leaves the call, the computer plays
  for them until they're back. Restarting the server ends a game in progress.
- **People:** a volume slider for each person and for the movie. The host (who
  started the call) can mute, stop a share, remove someone or pass on the role.

- **Full screen:** new chat messages pop up over the video and fade. The Chat
  button opens a reply box without leaving full screen.

## Themes

The palette button (or Settings, on a phone) has nine themes, light, dark or
automatic, pictures to put behind the tiles (or your own photo), and the four
tile colours. Each person picks their own, and it is saved in their browser.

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
